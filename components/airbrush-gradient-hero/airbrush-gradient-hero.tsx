"use client"

import * as React from "react"

type Colors = {
  /** The unpainted dark. */
  base: string
  /** First coat: the deep colour the spray fades in with. */
  mist: string
  /** Second coat, where the spray gets dense. */
  glow: string
  /** The brightest part of the floor. */
  light: string
  /** The warm edge under the floor. */
  ember: string
}

const COLORS: Colors = { base: "#141611", mist: "#253e76", glow: "#657ab6", light: "#b3bde4", ember: "#602f22" }

// #region car
// The car as you see it from low beside its door: the nose is far off to the left and the near
// end runs out of the frame. One unit is the visible length; y goes up from the floor.
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
type Pt = [number, number]
// Its upper edge from the lip of the nose to the roof, as cubic curves.
const TOP: number[][] = [
  [0.03, 0.03, 0.006, 0.12, -0.006, 0.2, 0.004, 0.262],
  [0.004, 0.262, 0.012, 0.334, 0.045, 0.374, 0.11, 0.398],
  [0.11, 0.398, 0.2, 0.426, 0.28, 0.444, 0.36, 0.47],
  [0.36, 0.47, 0.45, 0.502, 0.52, 0.572, 0.62, 0.624],
  [0.62, 0.624, 0.74, 0.684, 0.9, 0.716, 1.25, 0.744],
]
const curve = (c: number[], n: number): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n
    const q = 1 - t
    const k = [q * q * q, 3 * q * q * t, 3 * q * t * t, t * t * t]
    return [k[0] * c[0] + k[1] * c[2] + k[2] * c[4] + k[3] * c[6], k[0] * c[1] + k[1] * c[3] + k[2] * c[5] + k[3] * c[7]]
  })
const outline = (): Pt[] => TOP.flatMap((c, i) => curve(c, 16).slice(i ? 1 : 0))
const WHEELS = [
  { x: 0.088, y: 0.172, w: 0.037, h: 0.102 },
  { x: 0.665, y: 0.27, w: 0.082, h: 0.148 },
]
// Single passes of the airbrush: a curve, how wide it gets, how wide it starts and ends.
const STROKES: { c: number[]; w: number; a: number; b: number }[] = [
  { c: [0.4, 0.44, 0.51, 0.51, 0.62, 0.612, 0.8, 0.648], w: 0.0052, a: 0.1, b: 1 },
  { c: [0.8, 0.648, 0.92, 0.676, 1.05, 0.69, 1.25, 0.704], w: 0.0062, a: 0.85, b: 1 },
  { c: [0.565, 0.52, 0.7, 0.592, 0.86, 0.628, 1.25, 0.664], w: 0.014, a: 0.05, b: 1 },
  { c: [0.435, 0.428, 0.47, 0.462, 0.51, 0.494, 0.575, 0.524], w: 0.0062, a: 0.1, b: 0.1 },
  { c: [0.178, 0.188, 0.196, 0.262, 0.226, 0.33, 0.272, 0.376], w: 0.0052, a: 0.7, b: 0.1 },
  { c: [0.2, 0.186, 0.214, 0.232, 0.232, 0.268, 0.256, 0.296], w: 0.004, a: 0.6, b: 0.1 },
  { c: [0.17, 0.142, 0.24, 0.162, 0.31, 0.178, 0.4, 0.186], w: 0.0052, a: 0.2, b: 0.1 },
  { c: [0.024, 0.306, 0.036, 0.336, 0.07, 0.354, 0.13, 0.364], w: 0.005, a: 0.2, b: 0.1 },
]
// #endregion

// The body, measured: how far every point is from its edge, and how far along the roof it is.
const MW = 800
const MH = 500
const MX = -0.3
const MY = -0.05
const MS = 500
const SCREEN_FONT = 'Anybody, "Arial Black", Arial, sans-serif'
const measure = () => {
  const cv = document.createElement("canvas")
  cv.width = MW
  cv.height = MH
  const g = cv.getContext("2d", { willReadFrequently: true })!
  const top = outline()
  g.beginPath()
  for (const [x, y] of [...top, [1.4, 0.75], [1.4, -0.2], [0.034, -0.2]]) g.lineTo((x - MX) * MS, MH - (y - MY) * MS)
  g.fill()
  const px = g.getImageData(0, 0, MW, MH).data
  const n = MW * MH
  const outer = new Float64Array(n)
  const inner = new Float64Array(n)
  for (let i = 0; i < n; i++) {
    const a = px[i * 4 + 3] / 255
    outer[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, 0.5 - a) ** 2
    inner[i] = a === 1 ? 1e20 : a === 0 ? 0 : Math.max(0, a - 0.5) ** 2
  }
  spread(outer)
  spread(inner)
  const out = new Float32Array(n)
  // stored bottom row first, the way WebGL reads it
  for (let j = 0; j < MH; j++) for (let i = 0; i < MW; i++) out[(MH - 1 - j) * MW + i] = (Math.sqrt(outer[j * MW + i]) - Math.sqrt(inner[j * MW + i])) / MS
  return out
}
// Exact squared distances, one row and one column at a time.
const spread = (grid: Float64Array) => {
  const line = (from: number, step: number, n: number) => {
    const f = new Float64Array(n)
    const v = new Int32Array(n)
    const z = new Float64Array(n + 1)
    for (let i = 0; i < n; i++) f[i] = grid[from + i * step]
    let k = 0
    z[0] = -1e20
    z[1] = 1e20
    for (let q = 1; q < n; q++) {
      let s = 0
      do {
        const r = v[k]
        s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2
      } while (s <= z[k] && --k > -1)
      k++
      v[k] = q
      z[k] = s
      z[k + 1] = 1e20
    }
    k = 0
    for (let q = 0; q < n; q++) {
      while (z[k + 1] < q) k++
      grid[from + q * step] = f[v[k]] + (q - v[k]) ** 2
    }
  }
  for (let x = 0; x < MW; x++) line(x, MW, MH)
  for (let y = 0; y < MH; y++) line(y * MW, 1, MW)
}

type Stage = { w: number; h: number; ground: number; k: number; sx: number; nose: number; unit: number }

// #region stage
// Stand the car between the headline and the copy. low = top of the copy, words = bottom of the headline.
const stageFor = (w: number, h: number, low: number, words: number): Stage => {
  const unit = clamp(Math.min(w, h) / 800, 0.5, 1.6)
  const ground = low - 34 * unit - 8
  const room = Math.max(80, ground - words - 10 * unit)
  // a narrow page sees less of the car, so it can stay big
  const cut = clamp(mix(0.66, 1, (w / h - 0.5) / 0.7), 0.66, 1)
  const roof = mix(0.65, 0.728, (cut - 0.66) / 0.34)
  const k = Math.min(room / roof, (w * 0.93) / cut)
  const sx = clamp((w * 0.66) / (k * cut), 1, 1.3)
  return { w, h, ground, k, sx, nose: w - cut * k * sx, unit }
}
// #endregion

// #region dust
// Every line of the car is a crowd of loose specks. Six numbers each: home x and y, radius,
// strength, colour (0 red, 1 white, 3 rust, 4 white on the roofline, 5 lettering) and how far it is thrown.
const SPECK = 6
// the road climbs a little towards the near end
const CLIMB = 0.018
const dustFor = (s: Stage, number: string, texture: number) => {
  const out: number[] = []
  let seed = 4177
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const bell = () => (rand() + rand() + rand() + rand() - 2) * 0.86
  const X = (x: number) => s.nose + x * s.k * s.sx
  const Y = (y: number) => s.ground - y * s.k
  const fine = clamp(s.unit, 0.62, 1.25)
  const put = (x: number, y: number, r: number, a: number, c: number) => {
    if (x > -40 && x < s.w + 40) out.push(x, y, r, a, c, 0.3 + 2.9 * Math.pow(rand(), 2))
  }
  // a red pass: a dense heart, a soft edge and a few strays
  const pass = (x: number, y: number, w: number, a: number) => {
    const core = rand() < 0.86
    const far = core ? bell() * w * 0.5 : bell() * (w * 1.1 + 2.6 * fine)
    const t = rand() * 6.2832
    put(x + Math.cos(t) * far, y + Math.sin(t) * far, (core ? 0.62 + 0.5 * rand() : 0.45 + 0.4 * rand()) * fine, a * (core ? 0.62 + 0.38 * rand() : 0.4 * rand()), 0)
  }
  for (const q of STROKES) {
    const pts = curve(q.c, 60).map(([x, y]) => [X(x), Y(y)])
    const long = pts.reduce((l, p, i) => (i ? l + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0)
    const wide = Math.max(1.1, q.w * s.k)
    for (let i = 0; i < long * (3.2 + wide * 2.1); i++) {
      const t = rand()
      const j = Math.min(59, Math.floor(t * 60))
      const f = t * 60 - j
      const swell = mix(q.a, q.b, t) + Math.pow(Math.sin(Math.PI * t), 0.7) * (1 - Math.max(q.a, q.b) * 0.8)
      if (rand() > 0.25 + swell) continue
      pass(mix(pts[j][0], pts[j + 1][0], f), mix(pts[j][1], pts[j + 1][1], f), wide * clamp(swell, 0.12, 1), 0.5 + 0.5 * clamp(swell, 0, 1))
    }
  }
  // wheels: one thin turn of the wrist, and paint pooled where it touches the road
  for (const q of WHEELS) {
    const rx = q.w * s.k * s.sx
    const ry = q.h * s.k
    for (let i = 0; i < (rx + ry) * 3.14 * 4.4; i++) {
      const t = rand() * 6.2832
      const weight = 0.62 + 0.38 * Math.sin(t + 0.5)
      if (rand() < 0.4 + weight) pass(X(q.x) + Math.cos(t) * rx, Y(q.y) + Math.sin(t) * ry, Math.max(1, 0.0034 * s.k), 0.42 + 0.5 * weight)
    }
    for (let i = 0; i < rx * ry * 4.5; i++) {
      const x = rand() * 2 - 1
      const y = rand() * 2 - 1
      if (x * x + y * y > 0.98) continue
      const inner = Math.hypot((x - 0.17) / 0.98, y + 0.25)
      const deep = inner - 0.98 + bell() * 0.07
      if (deep > 0 && rand() < 0.12 + deep * 7) put(X(q.x) + x * rx, Y(q.y) + y * ry, (0.45 + 0.5 * rand()) * fine, 0.35 + 0.65 * rand(), 0)
    }
  }
  // the number, through a stencil: red inside, a pale line around it
  if (number) {
    const box = 260
    const cv = document.createElement("canvas")
    cv.width = cv.height = box
    const g = cv.getContext("2d", { willReadFrequently: true })!
    g.font = "900 200px " + SCREEN_FONT
    if ("fontStretch" in g) (g as unknown as { fontStretch: string }).fontStretch = "normal"
    g.textAlign = "center"
    const m = g.measureText(number)
    const tall = m.actualBoundingBoxAscent || 145
    g.setTransform(Math.min(200, 74 * number.length + 26) / m.width, 0, 0, 200 / tall, box / 2, 230)
    g.fillText(number, 0, 0)
    const px = g.getImageData(0, 0, box, box).data
    const has = (x: number, y: number) => x >= 0 && y >= 0 && x < box && y < box && px[(Math.floor(y) * box + Math.floor(x)) * 4 + 3] > 127
    const high = 0.215 * s.k
    const e = high / 200
    // seen at an angle: it leans forward and climbs with the bodywork
    const place = (x: number, y: number): Pt => {
      const u = (x - box / 2) * e * 0.94 * Math.min(s.sx, 1.12)
      const v = (230 - y) * e
      return [X(0.345) + u + v * 0.2, Y(0.212) - v * (1 + (u / high) * 0.16) - u * 0.2]
    }
    const rim = Math.max(1.1, 0.0032 * s.k) / e
    const tries = high * high * 4.6
    for (let i = 0; i < tries; i++) {
      const x = rand() * box
      const y = rand() * box
      const on = has(x, y)
      let near = false
      for (let j = 0; j < 8 && !near; j++) near = has(x + Math.cos(j * 0.7854) * rim, y + Math.sin(j * 0.7854) * rim) !== on
      if (!on && !near) continue
      const [a, b] = place(x, y)
      // the paint thins towards the upper right, where the hand was moving away
      const worn = smooth(0.35, 1.15, (x / box) * 0.55 + (1 - y / box) * 0.6)
      if (on && !near) {
        if (rand() < 1 - 0.62 * worn) put(a, b, (0.5 + 0.6 * rand()) * fine, 0.4 + 0.6 * rand(), rand() < 0.012 ? 1 : 0)
        if (rand() < 0.02) put(a + bell() * 9 * fine, b + bell() * 9 * fine, 0.5 * fine, 0.7 * rand(), 0)
      } else if (!on) {
        for (let j = 0; j < 3; j++) put(a + bell() * 0.6, b + bell() * 0.6, (0.42 + 0.3 * rand()) * fine, (0.35 + 0.65 * rand()) * (1 - 0.35 * worn), 1)
      }
    }
  }
  // the light on the roof: white specks, crowded in places, a few of them hot
  const top = outline().map(([x, y]) => [X(x), Y(y)])
  let run = 0
  const lit = (x: number) => 0.16 + 0.84 * Math.pow(0.5 + 0.5 * Math.sin(x / (31 * fine) + 1.3 * Math.sin(x / (83 * fine))), 1.5)
  for (let i = 5; i < top.length; i++) {
    const [ax, ay] = top[i - 1]
    const [bx, by] = top[i]
    const l = Math.hypot(bx - ax, by - ay)
    for (let j = 0; j < l * 6; j++) {
      const t = rand()
      const at = run + t * l
      if (rand() > lit(at) * smooth(0, 70, at)) continue
      const hot = Math.pow(rand(), 9)
      const off = (1 + Math.abs(bell()) * 5.2 + 30 * Math.pow(rand(), 5)) * fine
      put(mix(ax, bx, t) + ((by - ay) / l) * off, mix(ay, by, t) - ((bx - ax) / l) * off, (0.42 + 0.36 * rand() + 1.7 * hot) * fine, clamp(0.12 + 0.88 * Math.pow(rand(), 1.5) + hot, 0, 1) * Math.min(1, texture + 0.3), 4)
    }
    run += l
  }
  // a second, fainter crest hanging in the spray behind the screen
  for (let i = 0; i < s.k * 1.3; i++) {
    const t = rand()
    const x = mix(0.5, 0.98, t)
    if (rand() > lit(X(x) * 1.3) * Math.sin(Math.PI * t)) continue
    const hot = Math.pow(rand(), 6)
    put(X(x), Y(0.655 + 0.09 * Math.sin(t * 2.1)) + bell() * 3.6 * fine, (0.5 + 0.4 * rand() + 1.4 * hot) * fine, 0.3 + 0.7 * rand(), 1)
  }
  // loose dust: thick over the roof and the road, a little of it on the bodywork
  const mapAt = (x: number) => {
    let i = 1
    while (i < top.length - 1 && top[i][0] < x) i++
    const [ax, ay] = top[i - 1]
    return mix(ay, top[i][1], clamp((x - ax) / (top[i][0] - ax || 1), 0, 1))
  }
  const crowd = Math.min(9000, (s.w * s.h) / 110) * texture
  for (let i = 0; i < crowd; i++) {
    const u = Math.pow(rand(), 0.7)
    const x = s.nose + u * (s.w - s.nose)
    const up = -Math.log(1 - rand() * 0.985) * s.k * mix(0.02, 0.17, u)
    const hot = Math.pow(rand(), 14)
    put(x, mapAt(x) - up, (0.36 + 0.32 * rand() + 1.3 * hot) * fine, 0.12 + 0.88 * Math.pow(rand(), 2.8), rand() < 0.03 ? 3 : 1)
  }
  for (let i = 0; i < crowd * 0.75; i++) {
    const x = rand() * s.w
    const c = clamp((x - s.nose) / (s.k * s.sx), 0, 1)
    const up = -Math.log(1 - rand() * 0.99) * s.k * mix(0.018, 0.085, c)
    const low = rand() < 0.3
    const hot = Math.pow(rand(), 16)
    put(x, s.ground - CLIMB * (x - s.nose) + (low ? Math.pow(rand(), 1.4) * 30 * s.unit : -up), (0.4 + 0.4 * rand() + 1.5 * hot) * fine, 0.16 + 0.84 * Math.pow(rand(), 2.2), low && rand() < 0.6 ? 3 : 1)
  }
  // and on the bodywork, thicker low down and towards the near end
  for (let i = 0; i < crowd * 1.5; i++) {
    const x = rand()
    const y = rand()
    if (rand() > 0.07 + 0.95 * Math.pow(x, 1.5) * (1 - y * 0.75) + 0.5 * Math.pow(1 - y, 4)) continue
    const at = X(0.02 + x * 0.98)
    const hot = Math.pow(rand(), 18)
    put(at, mix(s.ground - 0.05 * s.k, mapAt(at) + 5, y), (0.36 + 0.3 * rand() + 1.2 * hot) * fine, 0.1 + 0.8 * Math.pow(rand(), 2.2), rand() < 0.22 ? 3 : 1)
  }
  return new Float32Array(out)
}
// #endregion

const VERT = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a, 0., 1.); }`

const FRAG = `#version 300 es
precision highp float;
precision highp int;
out vec4 o;
uniform vec2 uSize;
uniform float uDpr, uGround, uK, uSx, uNose, uUnit, uTime, uIn, uTex;
uniform vec4 uBurst;
uniform vec3 uBase, uMist, uGlow, uLight, uEmber, uInk, uPaint;
uniform sampler2D uWind, uWords, uNoise, uMap;

uvec3 pcg(uvec3 v) {
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return v;
}
vec3 rnd(ivec2 c, uint s) { return vec3(pcg(uvec3(uvec2(c + 70000), s))) / 4294967295.; }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return textureLod(uNoise, (i + f + .5) / 512., 0.).x;
}
// One layer of droplets: at most one per cell, kept inside its cell.
// x = how much light it adds, y = a random number for its colour.
vec2 drops(vec2 p, float turn, float cell, uint seed, float r0, float r1, float chance, float tail) {
  float co = cos(turn), si = sin(turn);
  vec2 q = mat2(co, si, -si, co) * p / cell; ivec2 id = ivec2(floor(q));
  vec3 h = rnd(id, seed), k = rnd(id, seed + 57u);
  float r = mix(r0, r1, k.x * k.x * k.x);
  float soft = max(.5 / uDpr, (r - 1.) * .45);
  float room = max(.5 - (r + soft) / cell, 0.);
  float d = length((fract(q) - .5 - (h.xy - .5) * 2. * room) * cell);
  float here = smoothstep(0., .16, chance - h.z);
  float a = smoothstep(r + soft, r - soft, d);
  return vec2(here * a * mix(.24, 1., pow(k.y, tail)), k.z);
}
float look(vec2 c) { return texture(uMap, vec2((c.x + .3) / 1.6, (c.y + .05) / 1.)).r; }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 wind = texture(uWind, p / uSize).xy;
  float gale = length(wind);
  float u = p.x / uSize.x;
  vec2 k = vec2(uK * uSx, uK);
  vec2 c = vec2(p.x - uNose, uGround - p.y) / k;
  // the spray is read from where the wind took it
  vec2 m = p - wind;
  vec2 mc = vec2(m.x - uNose, uGround - m.y) / k;
  float along = clamp(mc.x, 0., 1.2);
  float far = look(mc) + max(-.3 - mc.x, 0.) + max(mc.y - .94, 0.);
  float torn = smoothstep(8., 80., gale);

  // The opening. The car starts as a planet: the same dark body with the same light on its edge.
  // It cracks, bursts, and the edge bends into the roofline while the dust comes down.
  float T = uIn * 5., after = max(T - 1.3, 0.), morph = 1., loose = 0.;
  vec2 q = m - uBurst.xy;
  float dist = length(q), side = 1.;
  if (uIn < 1.) {
    morph = clamp((after - .12) / 2.1, 0., 1.);
    morph = morph * morph * morph * (morph * (morph * 6. - 15.) + 10.);
    loose = smoothstep(0., .3, after) * (1. - morph);
    side = smoothstep(-.6, 1., dot(q / (dist + .01), vec2(-.35, -.94)));
    float squeeze = smoothstep(.7, 1.3, T);
    float ball = (dist - uBurst.z * (1. - .1 * squeeze * squeeze)) / uK;
    far = mix(ball, far, morph);
    // while it is loose the edge boils and is carried round
    if (loose > .002) {
    float turn = loose * 1.1 * exp(-dist / uBurst.w * 1.5);
    vec2 z = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q / uK;
    vec2 drift = z / (1. + after * .7);
    float boil = (vnoise(drift * 4.2 + 11.) - .5) * .62 + (vnoise(drift * 11. + 23.) - .5) * .26 + (vnoise(drift * 27. + 3.) - .5) * .1;
    far += boil * loose;
    }
  }

  // the body is only a gap in the spray
  float solid = smoothstep(.0035, -.0045, far) * (1. - torn * .32) * (1. - .9 * loose);
  vec2 flow = m / (uK * .2) + uTime * vec2(-.05, .028);
  float cloud = vnoise(flow) * .6 + vnoise(flow * 2.1 + 7.) * .4;
  float rise = max(far, 0.);
  float reach = mix(.045, .3, pow(min(along, 1.), 1.1)) * (.66 + .68 * cloud);
  float on = smoothstep(.1, .3, mc.y) * smoothstep(-.09, .02, mc.x);
  if (uIn < 1.) {
    along = mix(.55, along, morph);
    reach = mix(.085, reach, morph) + loose * .22;
    on = mix(mix(.03 + .97 * side, .8, smoothstep(0., .4, after)), on, morph) * smoothstep(0., .5, T);
    if (loose > .002) {
    // torn into wisps while it flies: noise pushed about by slower noise, like ink in water
    vec2 w = q / uK / (1. + after * .55);
    vec2 pull = vec2(vnoise(w * 3.1 + 5.), vnoise(w * 3.1 + 51.)) - .5;
    vec2 curl = vec2(vnoise(w * 6.5 + pull * 3.4 + 17.), vnoise(w * 6.5 + pull * 3.4 + 83.)) - .5;
    float wisp = vnoise(w * 5. + curl * 3.2 - after * .5) * .62 + vnoise(w * 15. + curl * 5.) * .38;
    cloud = mix(cloud, .04 + 4.6 * wisp * wisp * wisp + .9 * pow(1. - abs(2. * wisp - 1.), 9.), loose);
    }
  }
  float mist = (mix(.5, .72, min(along, 1.)) * exp(-pow(rise / reach, 1.15)) + mix(.2, .3, along) * exp(-rise / .016)) * on;
  mist = min(mist, .92) * (.82 + .36 * cloud) * (1. - .22 * loose);

  // the road: a band of light that climbs in front of the car towards the near end
  float over = (uGround - .018 * (p.x - uNose) - p.y + wind.y * .3) / uK;
  float swell = .86 + .28 * vnoise(vec2(m.x / (uK * .4) - uTime * .05, uTime * .04));
  float near = clamp(mc.x, -.4, 1.);
  float r1 = mix(.026, .094, smoothstep(-.4, 1., near)) * swell, r2 = mix(.055, .105, smoothstep(0., 1., near)) * swell;
  float up = max(over, 0.);
  float road = max(exp(-pow(up / r1, 2.)) * mix(.72, .97, smoothstep(-.6, .8, mc.x)), .5 * exp(-up / r2) * mix(1., .75, solid * smoothstep(.6, 0., mc.x)));
  road = max(road, .44 * exp(-pow(up / .19, 1.4)) * smoothstep(.03, -.02, mc.x) * smoothstep(-.75, 0., mc.x));
  // it comes down as falling dust and tightens into a band
  float down = uIn < 1. ? smoothstep(.7, 2.9, after) : 1.;
  road = mix(.5 * exp(-up / .55) * exp(min(over, 0.) / .05), road, down) * down;
  if (uIn < 1.) road *= mix(exp(min(over, 0.) / .04), 1., smoothstep(.8, 1., down));
  float under = max(-over, 0.) * uK / (mix(9., 26., u) * uUnit);

  float paint = 1. - (1. - mist * (1. - solid)) * (1. - road);

  // the headline: a wind only frays its edge
  vec3 word = texture(uWords, (p - wind * .08) / uSize).xyz;
  float grit = vnoise(p / 1.3 + 90.);
  float ink = smoothstep(.5 - .5 * (1. - torn), .5 + .5 * (1. - torn) + .001, word.z * (1. - torn * grit * .55));
  ink = mix(word.z, ink, torn) * smoothstep(0., .35, (uIn < 1. ? smoothstep(1.7, 2.9, after) : 1.) * 1.4 - grit * .5);
  paint += (1. - paint) * word.x * .1 * (uIn < 1. ? smoothstep(2.2, 3.2, after) : 1.);
  float veil = 0.;
  vec3 lava = vec3(0.);
  if (uIn < 1. && after < 1.6) {
    float charge = smoothstep(.35, 1.3, T), hold = smoothstep(.05, .55, T);
    float R = uBurst.z * (1. - .1 * smoothstep(.7, 1.3, T)) * (1. + after * 1.6);
    vec2 b = q / R;
    float bulge = sqrt(max(1. - dot(b, b), 0.)), disc = smoothstep(1.004, .996, length(b));
    vec2 land = b / (.5 + .5 * bulge) * 2.1 + vec2(T * .16, 3.);
    float rock = vnoise(land * 1.4) * .5 + vnoise(land * 3.7) * .3 + vnoise(land * 11.) * .2;
    float day = max(dot(vec3(b, bulge), normalize(vec3(-.35, -.94, .06))), 0.);
    // cracks open from the inside as it draws in
    float seam = abs(vnoise(land * 1.9 + rock * .9) - .5) + .35 * abs(vnoise(land * 5.3 + 8.) - .5);
    // and once it goes, the crust is eaten away from those cracks outwards
    disc *= smoothstep(0., .06, seam + .25 * rock + .1 - after * 1.7);
    float wide = mix(.004, .05, charge) + after * .16;
    float crack = (smoothstep(wide, wide * .2, seam) + .4 * exp(-seam / (.02 + .1 * charge))) * smoothstep(0., .25, charge - rock * .45);
    float limb = .3 * exp((length(b) - 1.) / .05) * side;
    veil = (pow(day, 1.1) * (.12 + .75 * rock * rock) + limb) * disc * hold;
    lava = mix(uPaint, vec3(1., .72, .5), clamp(charge * charge * smoothstep(wide * .6, 0., seam) * .8 + after * 2., 0., .85)) * crack * disc * hold;
    // the burst: one soft flash and a thin ring running out ahead of the dust
    float ringAt = uBurst.z + uBurst.w * 1.5 * (1. - exp(-1.9 * after));
    float ring = (.25 + 1.1 * vnoise(q / (dist + 1.) * 13. + 60.)) * exp(-pow((dist - ringAt) / (uBurst.w * (.01 + after * .09)), 2.)) * exp(-after * 2.4) * smoothstep(0., .05, after);
    float flash = exp(-dist * dist / pow(uBurst.z * (.7 + after * 3.), 2.)) * exp(-after * 4.5) * smoothstep(0., .07, after);
    veil = 1. - (1. - min(veil, 1.)) * (1. - min(ring * .5, 1.)) * (1. - flash * .92);
  }

  // fine grain: the coat is a crowd of tiny specks, never a flat tone
  float g1 = rnd(ivec2(p * 1.25), 5u).x, g2 = vnoise(p / .95 + 31.);
  float tooth = (g1 * .45 + g2 * .55 - .5) * uTex;
  float local = max(paint * (1. + tooth * mix(1.9, .34, smoothstep(.1, .85, paint))), 0.);
  vec3 col = mix(uBase, uMist, clamp(local / .46, 0., 1.));
  col = mix(col, uGlow, clamp((local - .46) / .32, 0., 1.));
  col = mix(col, uLight, clamp((local - .78) / .22, 0., 1.));
  float ragged = under + tooth * .5;
  float gone = smoothstep(.7, 1.8, ragged);
  col = mix(mix(col, uEmber, smoothstep(.02, 1.1, ragged) * (down < 1. ? down * (1. - gone) : 1.)), uBase, gone * down);

  if (veil > 0.) {
    float thick = max(veil * (1. + tooth * mix(1.9, .34, smoothstep(.1, .85, veil))), 0.);
    vec3 fog = mix(uBase, uMist, clamp(thick / .46, 0., 1.));
    fog = mix(fog, uGlow, clamp((thick - .46) / .32, 0., 1.));
    fog = mix(fog, uLight, clamp((thick - .78) / .22, 0., 1.));
    col = 1. - (1. - col) * (1. - max(fog - uBase, 0.));
  }
  col = 1. - (1. - col) * (1. - clamp(lava * (1. + tooth * .7), 0., 1.));

  // specks fixed in the coat
  float wet = max(paint * mix(1., smoothstep(1.6, .4, under), down), veil * .6) + solid * down * .05 * smoothstep(.1, .9, c.x);
  float chance = pow(max(wet, 0.), .8);
  vec3 lit = mix(uLight, vec3(1.), .72);
  if (chance > .004) {
    vec2 d1 = drops(m, .35, 3.7, 11u, .42, .95, chance, 2.4);
    vec2 d2 = drops(p - wind * 1.3, -.6, 6.9, 23u, .5, 1.45, chance * .8, 2.6);
    col = mix(col, lit, clamp(max(d1.x * .75, d2.x) * uTex, 0., 1.));
  }
  // the type stands in the same light: brightest over the spray, cooler in the dark
  vec3 face = mix(mix(uGlow, uLight, .45), uInk, smoothstep(-.05, .72, u + (.5 - p.y / uSize.y) * .1)) * (1. - .16 * grit * uTex);
  col = mix(col, face, ink);
  col += (rnd(ivec2(gl_FragCoord.xy), 3u) - .5) / 255.;
  o = vec4(col, 1.);
}`

// The specks. Each one reads the wind at its home and is thrown its own distance.
const DUST_VERT = `#version 300 es
precision highp float;
in vec2 aHome;
in vec4 aKind;
uniform vec2 uSize;
uniform float uDpr, uTime, uIn;
uniform vec4 uBurst;
uniform float uNose;
uniform sampler2D uWind, uNoise, uWords;
out float vR, vA, vC, vT;
vec3 dice(uint n) {
  uvec3 v = uvec3(n, n ^ 7919u, n * 31u + 5u) * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v) / 4294967295.;
}
void main() {
  vec3 roll = dice(uint(gl_VertexID));
  float a = roll.x, b = roll.y, e = roll.z;
  vec2 d = textureLod(uWind, aHome / uSize, 0.).xy;
  float g = length(d), turn = a * 6.283 + uTime * (.5 + b);
  vec2 p = aHome + d * aKind.w + vec2(cos(turn), sin(turn)) * g * .42 * b;
  // It starts in the planet: red ones in the cracks, the bright ones strung along its edge.
  // Neighbours stay neighbours, so what tears and gathers is matter and not a shower of dots.
  float born = 1.;
  if (uIn < 1.) {
    float T = uIn * 5., after = max(T - 1.3, 0.), span = uBurst.w;
    vec3 roll2 = dice(uint(gl_VertexID) + 900001u);
    float squeeze = smoothstep(.7, 1.3, T), R = uBurst.z * (1. - .1 * squeeze * squeeze);
    bool rim = aKind.z > 3.5 && aKind.z < 4.5;
    vec2 at = (aHome - uBurst.xy) / (uSize * vec2(.6, .56)) + (roll2.xy - .5) * .7;
    float lon = at.x * 1.45 + T * .16, lat = at.y * 1.35;
    vec3 grain = vec3(sin(lon) * cos(lat), sin(lat), cos(lon) * cos(lat));
    float far = 1.;
    if (rim) {
      float round = mix(3.55, -.42, clamp((aHome.x - uNose) / (uSize.x - uNose), 0., 1.)) + (roll2.x - .5) * .16;
      grain = vec3(cos(round), -sin(round), .2);
      far = 1.004 + .05 * roll2.y * roll2.y * roll2.y;
    }
    // thrown out in clumps, carried round, slowing in its own dust
    float clump = textureLod(uNoise, grain.xy * .006 + .3, 0.).r * .55 + textureLod(uNoise, grain.xy * .017 + .7, 0.).r * .45;
    float fly = 1. - exp(-3.6 * after);
    float push = rim ? .16 + .3 * clump + .2 * e * e : .08 + 1. * clump * (.3 + e) + .55 * e * e * e;
    vec2 way = grain.xy + (roll2.yz - .5) * (rim ? .1 : .5);
    vec2 o = grain.xy * R * far + way * span * push * fly;
    float round2 = fly * 1.15 * exp(-length(o) / span * 1.4) + after * .1;
    o = mat2(cos(round2), sin(round2), -sin(round2), cos(round2)) * o;
    // and home along a curve
    float s = clamp((after - .18 - .4 * clump - .45 * roll2.z * roll2.z) / 2., 0., 1.);
    s = s * s * s * (s * (s * 6. - 15.) + 10.);
    vec2 gap = uBurst.xy + o - aHome;
    float bend = s * (1. - s) * 2.6;
    p += mat2(cos(bend), sin(bend), -sin(bend), cos(bend)) * gap * (1. - s);
    float day = max(dot(grain, normalize(vec3(-.35, -.94, .25))), 0.);
    float early = rim ? smoothstep(.02, .75, day) : step(0., grain.z) * (aKind.z < .5 ? smoothstep(.5, 1.2, T) * .3 * a : .03 + .5 * day * a);
    if (aKind.z > 4.5) early *= .4;
    early *= smoothstep(.05, .6, T);
    born = mix(mix(early, .3 + .7 * a, smoothstep(0., .16, after)), 1., s);
    if (aKind.z > 4.5) born *= 1. - smoothstep(.76, .92, uIn);
  }
  // the loosest ones never quite hold still
  p += vec2(sin(uTime * (.5 + a) + b * 6.), cos(uTime * (.4 + b) + a * 6.)) * .55 * smoothstep(1.2, 2.2, aKind.w);
  float loose = smoothstep(0., 90., g * aKind.w);
  vR = aKind.x * mix(1., .82, loose);
  vA = aKind.y * born * mix(1., .55, loose);
  // specks right beside a letter are held back, so the headline keeps its edge
  if (aKind.z < 4.5) vA *= 1. - .85 * smoothstep(.04, .3, textureLod(uWords, p / uSize, 0.).x) * smoothstep(.7, .95, uIn);
  vC = aKind.z;
  vT = .76 + .34 * b;
  gl_Position = vec4(p.x / uSize.x * 2. - 1., 1. - p.y / uSize.y * 2., 0., 1.);
  gl_PointSize = (vR * (vR > 1.25 && vC > .5 ? 7. : 2.) + 1.6) * uDpr;
}`
const DUST_FRAG = `#version 300 es
precision highp float;
in float vR, vA, vC, vT;
uniform float uDpr;
uniform vec3 uPaint, uLight, uEmber, uInk;
out vec4 o;
void main() {
  float size = vR * (vR > 1.25 && vC > .5 ? 7. : 2.) + 1.6;
  float d = length(gl_PointCoord - .5) * size;
  float a = smoothstep(vR + .45, vR - .45, d);
  // the hot ones bloom
  if (vR > 1.25 && vC > .5) a += .34 * exp(-d * d / (vR * vR * 2.6)) * smoothstep(size * .5, size * .3, d);
  vec3 c = vC < .5 ? uPaint * vT : vC > 2.5 && vC < 3.5 ? mix(uEmber, vec3(1., .84, .76), .62) : vC > 4.5 ? uInk : mix(uLight, vec3(1.), .8);
  o = vec4(c, 1.) * min(a, 1.) * vA;
}`

const GW = 56
type Puff = { x: number; y: number; vx: number; vy: number; r: number }

// #region wind
// A small grid of air. v is how fast it moves, d is how far it has carried the dust.
// A resting pointer adds nothing; the dust sinks back by itself.
const makeAir = (gw: number, gh: number) => ({ gw, gh, v: new Float32Array(gw * gh * 2), d: new Float32Array(gw * gh * 2), live: 0 })
type Air = { gw: number; gh: number; v: Float32Array; d: Float32Array; live: number }
const LIMIT = 150
const blow = (air: Air, cell: number, x: number, y: number, vx: number, vy: number, r: number, burst: number) => {
  for (let j = 0; j < air.gh; j++)
    for (let i = 0; i < air.gw; i++) {
      const dx = (i + 0.5) * cell - x
      const dy = (j + 0.5) * cell - y
      const far = Math.hypot(dx, dy)
      const k = Math.exp(-(far * far) / (r * r))
      if (k < 0.004) continue
      const n = (j * air.gw + i) * 2
      air.v[n] += vx * k + (burst * k * dx) / (far + r * 0.3)
      air.v[n + 1] += vy * k + (burst * k * dy) / (far + r * 0.3)
      air.live = 1
    }
}
const stepAir = (air: Air, dt: number) => {
  if (!air.live) return
  const { gw, gh, v, d } = air
  const slow = Math.exp(-dt / 0.55)
  const back = Math.exp(-dt / 1.2)
  const mixIn = 1 - Math.exp(-dt / 0.35)
  let top = 0
  for (let j = 0; j < gh; j++)
    for (let i = 0; i < gw; i++)
      for (let k = 0; k < 2; k++) {
        const n = (j * gw + i) * 2 + k
        const l = i ? n - 2 : n
        const r = i < gw - 1 ? n + 2 : n
        const a = j ? n - gw * 2 : n
        const b = j < gh - 1 ? n + gw * 2 : n
        v[n] = mix(v[n], (v[l] + v[r] + v[a] + v[b]) / 4, mixIn) * slow
        const next = (d[n] + v[n] * dt) * back
        d[n] = LIMIT * Math.tanh(next / LIMIT)
        top = Math.max(top, Math.abs(d[n]), Math.abs(v[n]) * 0.2)
      }
  if (top < 0.02) {
    v.fill(0)
    d.fill(0)
    air.live = 0
  }
}
// #endregion

const rgb = (hex: string) => {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255)
}

// The headline as a picture: blurred twice in red and green, sharp in blue.
const traceWords = (el: HTMLElement | null, host: HTMLElement, w: number, h: number, dpr: number) => {
  const cv = document.createElement("canvas")
  cv.width = Math.round(w * dpr)
  cv.height = Math.round(h * dpr)
  const g = cv.getContext("2d")
  if (!el || !g) return null
  const box = host.getBoundingClientRect()
  const css = getComputedStyle(el)
  g.scale(cv.width / box.width, cv.height / box.height)
  g.font = [css.fontStyle, css.fontWeight, css.fontSize, css.fontFamily].join(" ")
  if ("fontStretch" in g) (g as unknown as { fontStretch: string }).fontStretch = "extra-expanded"
  g.textBaseline = "alphabetic"
  g.fillStyle = "#fff"
  el.querySelectorAll("[data-word]").forEach((n) => {
    const r = n.getBoundingClientRect()
    const text = n.textContent || ""
    const m = g.measureText(text)
    g.save()
    g.translate(r.left - box.left, r.top - box.top + (r.height + m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2)
    g.scale(r.width / (m.width || 1), 1)
    g.fillText(text, 0, 0)
    g.restore()
  })
  return cv
}
const soften = (src: HTMLCanvasElement, w: number, h: number) => {
  const tw = Math.max(1, Math.ceil(w / 4))
  const th = Math.max(1, Math.ceil(h / 4))
  const cv = document.createElement("canvas")
  cv.width = tw
  cv.height = th
  const g = cv.getContext("2d", { willReadFrequently: true })!
  g.drawImage(src, 0, 0, tw, th)
  const px = g.getImageData(0, 0, tw, th).data
  let a = new Float32Array(tw * th)
  for (let i = 0; i < a.length; i++) a[i] = px[i * 4 + 3]
  const blur = (from: Float32Array<ArrayBuffer>, r: number) => {
    let cur = from
    for (const [n, m, step, skip] of [[tw, th, 1, tw], [th, tw, tw, 1]]) {
      const to = new Float32Array(cur.length)
      for (let j = 0; j < m; j++) {
        let sum = 0
        for (let i = -r; i < n; i++) {
          if (i + r < n) sum += cur[j * skip + (i + r) * step]
          if (i - r - 1 >= 0) sum -= cur[j * skip + (i - r - 1) * step]
          if (i >= 0) to[j * skip + i * step] = sum / (2 * r + 1)
        }
      }
      cur = to
    }
    return cur
  }
  const k = clamp(Math.min(w, h) / 800, 0.5, 1.4)
  const near = Math.max(1, Math.round(2 * k))
  a = blur(blur(a, near), near)
  const wide = blur(blur(a, Math.round(9 * k)), Math.round(9 * k))
  const img = g.createImageData(tw, th)
  for (let i = 0; i < a.length; i++) {
    img.data[i * 4] = a[i]
    img.data[i * 4 + 1] = wide[i]
    img.data[i * 4 + 3] = 255
  }
  g.putImageData(img, 0, 0)
  return cv
}


// The same picture on a 2D canvas, for browsers without WebGL2.
const paintStill = (cv: HTMLCanvasElement, s: Stage, map: Float32Array, dust: Float32Array, words: HTMLCanvasElement | null, c: Colors, ink: string, accent: string, texture: number, dpr: number) => {
  const g = cv.getContext("2d")
  if (!g) return
  cv.width = Math.round(s.w * dpr)
  cv.height = Math.round(s.h * dpr)
  const [base, mist, glow, light, ember] = [c.base, c.mist, c.glow, c.light, c.ember].map(rgb)
  let seed = 7
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const look = (x: number, y: number) => {
    const i = clamp((x - MX) * MS - 0.5, 0, MW - 1.001)
    const j = clamp((y - MY) * MS - 0.5, 0, MH - 1.001)
    const a = Math.floor(i)
    const b = Math.floor(j)
    const n = b * MW + a
    return mix(mix(map[n], map[n + 1], i - a), mix(map[n + MW], map[n + MW + 1], i - a), j - b) + Math.max(-0.3 - x, 0) + Math.max(y - 0.94, 0)
  }
  const low = document.createElement("canvas")
  low.width = Math.ceil(s.w)
  low.height = Math.ceil(s.h)
  const lg = low.getContext("2d")!
  const img = lg.createImageData(low.width, low.height)
  for (let y = 0; y < low.height; y++)
    for (let x = 0; x < low.width; x++) {
      const cx = (x - s.nose) / s.k / s.sx
      const cy = (s.ground - y) / s.k
      const lift = cy - (CLIMB * (x - s.nose)) / s.k
      const far = look(cx, cy)
      const solid = smooth(0.0035, -0.0045, far)
      const along = clamp(cx, 0, 1)
      const reach = mix(0.045, 0.3, Math.pow(along, 1.1))
      const up = Math.max(far, 0)
      const fog = (mix(0.5, 0.72, along) * Math.exp(-Math.pow(up / reach, 1.15)) + mix(0.2, 0.3, along) * Math.exp(-up / 0.016)) * smooth(0.1, 0.3, cy) * smooth(-0.09, 0.02, cx)
      const over = Math.max(lift, 0)
      const r1 = mix(0.026, 0.094, smooth(-0.4, 1, cx))
      const road = Math.max(Math.exp(-((over / r1) ** 2)) * mix(0.72, 0.97, smooth(-0.6, 0.8, cx)), 0.5 * Math.exp(-over / mix(0.055, 0.105, smooth(0, 1, cx))))
      const haze = 0.44 * Math.exp(-Math.pow(over / 0.19, 1.4)) * smooth(0.03, -0.02, cx) * smooth(-0.75, 0, cx)
      const flat = 1 - (1 - fog * (1 - solid)) * (1 - Math.max(road, haze))
      const tooth = ((rand() + rand()) / 2 - 0.5) * texture
      let p = flat * (1 + tooth * mix(1.9, 0.34, smooth(0.1, 0.85, flat)))
      if (rand() < 0.05 * flat * texture) p += rand() * 0.6
      const ragged = (Math.max(-lift, 0) * s.k) / (mix(9, 26, x / s.w) * s.unit) + tooth * 0.5
      for (let i = 0; i < 3; i++) {
        let v = mix(base[i], mist[i], clamp(p / 0.46, 0, 1))
        v = mix(v, glow[i], clamp((p - 0.46) / 0.32, 0, 1))
        v = mix(v, light[i], clamp((p - 0.78) / 0.22, 0, 1))
        img.data[(y * low.width + x) * 4 + i] = mix(mix(v, ember[i], smooth(0.02, 1.1, ragged)), base[i], smooth(0.7, 1.8, ragged)) * 255 + rand()
      }
      img.data[(y * low.width + x) * 4 + 3] = 255
    }
  lg.putImageData(img, 0, 0)
  g.setTransform(dpr, 0, 0, dpr, 0, 0)
  g.drawImage(low, 0, 0)
  if (words) {
    const tint = words.getContext("2d")!
    tint.setTransform(1, 0, 0, 1, 0, 0)
    tint.globalCompositeOperation = "source-in"
    tint.fillStyle = ink
    tint.fillRect(0, 0, words.width, words.height)
    g.drawImage(words, 0, 0, s.w, s.h)
  }
  const dyes = [accent, "#f1f3fb", "#f1f3fb", "#d9b3a6", "#f1f3fb"]
  for (let i = 0; i < dust.length; i += SPECK) {
    g.globalAlpha = dust[i + 3]
    g.fillStyle = dyes[dust[i + 4]]
    g.beginPath()
    g.arc(dust[i], dust[i + 1], dust[i + 2], 0, 7)
    g.fill()
  }
  g.globalAlpha = 1
}

const FONT = "https://fonts.googleapis.com/css2?family=Anybody:wdth,wght@50..150,100..900&display=swap"

const CSS = `
.agh { container-type: size; position: relative; isolation: isolate; width: 100%; overflow: hidden; color: var(--agh-ink); font-family: Anybody, "Arial Black", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
.agh-cv { position: absolute; inset: 0; display: block; width: 100%; height: 100%; max-width: none; }
.agh-in { --g: clamp(20px, 4.5cqw, 72px); position: relative; box-sizing: border-box; height: 100%; padding: clamp(54px, 6.4cqh, 76px) var(--g) clamp(44px, 5cqh, 56px); display: flex; flex-direction: column; justify-content: space-between; }
.agh-title { margin: 0; font-size: calc(min(150cqw / var(--agh-w), 34cqh) * var(--agh-fit)); font-weight: 700; font-stretch: 150%; line-height: .9; letter-spacing: -.02em; white-space: nowrap; }
.agh-title > span { display: block; width: max-content; margin-left: -.05em; }
.agh-title b { display: inline-block; font-weight: inherit; }
.agh-title i { display: none; }
.agh[data-ready] .agh-title { color: transparent; }
.agh-copy { display: flex; align-items: center; justify-content: space-between; gap: 18px 40px; }
.agh-line { margin: 0; max-width: 23em; font-size: clamp(16px, 1.35cqw, 20px); font-weight: 460; line-height: 1.4; text-wrap: balance; }
.agh-cta { flex: none; display: inline-flex; align-items: center; min-height: 50px; box-sizing: border-box; padding: 0 26px; background: var(--agh-accent); color: #fff; font-size: 16px; font-weight: 700; font-stretch: 115%; line-height: 1; text-decoration: none; }
.agh-cta:hover { background: color-mix(in srgb, var(--agh-accent), #000 14%); }
.agh-cta:focus-visible { outline: 3px solid var(--agh-ink); outline-offset: 4px; }
@container (max-aspect-ratio: 1/1) {
  .agh-in { padding-top: clamp(56px, 10cqh, 120px); }
  .agh-copy { flex-direction: column; align-items: flex-start; }
  .agh-title { font-size: calc(min(150cqw / var(--agh-l), 15cqh) * var(--agh-fit)); }
  .agh-title i { display: block; height: 0; }
}
.agh-line { transition: opacity .6s ease-out; }
.agh-cta { transition: opacity .5s .25s ease-out, background-color .2s ease; }
.agh:not([data-act="done"]) :is(.agh-line, .agh-cta) { opacity: 0; pointer-events: none; }
.agh:not([data-act="done"]) .agh-cta:focus-visible { opacity: 1; }
.agh[data-act="wait"] :is(.agh-title, .agh-line, .agh-cta) { animation: agh-on .3s 5s ease-out both; }
@keyframes agh-on { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .agh .agh-title.agh-title, .agh .agh-line.agh-line, .agh .agh-cta.agh-cta { opacity: 1; animation: none; transition: none; } }
`

type HeroProps = {
  /** The headline. Runs on one line, and breaks between words on a tall page. */
  title?: string
  line?: string
  ctaLabel?: string
  ctaHref?: string
  /** Race number on the door, one to three characters. */
  number?: string
  /** Colours of the spray; any you leave out keep their default. */
  colors?: Partial<Colors>
  /** Colour of the text. */
  ink?: string
  /** Colour of the car's paint and the button. */
  accent?: string
  /** Strength of the grain and the loose dust. 0 is a clean gradient, 1 the default. */
  texture?: number
  /** Speed of the idle drift. 0 stands still. */
  speed?: number
  /** Any CSS length. */
  height?: string
  className?: string
}

export default function AirbrushGradientHero({
  title = "After dark",
  line = "Kedhareswer Naidu builds interfaces for the web. Mostly at night.",
  ctaLabel = "See the work",
  ctaHref = "#work",
  number = "07",
  colors,
  ink = "#f1f2fa",
  accent = "#dc2a1c",
  texture = 1,
  speed = 1,
  height = "100svh",
  className = "",
}: HeroProps) {
  const root = React.useRef(null as HTMLElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  const words = React.useRef(null as HTMLHeadingElement | null)
  const copy = React.useRef(null as HTMLDivElement | null)
  const cta = React.useRef(null as HTMLAnchorElement | null)
  const [flat, setFlat] = React.useState(false)
  const [ready, setReady] = React.useState(false)
  const [fit, setFit] = React.useState(1)
  // wait: nothing drawn yet. open: the opening runs. done: the copy is in.
  const [act, setAct] = React.useState("wait")
  const played = React.useRef(false)
  const list = title.trim().split(/\s+/)
  const c = { ...COLORS, ...colors }
  const live = React.useRef({ c, ink, accent, texture, speed })
  live.current = { c, ink, accent, texture, speed }
  const redraw = React.useRef(null as null | (() => void))
  const key = [c.base, c.mist, c.glow, c.light, c.ember, ink, accent, texture, speed].join()
  React.useEffect(() => redraw.current?.(), [key])

  React.useEffect(() => {
    const el = root.current
    const cv = canvas.current
    const head = words.current
    const low = copy.current
    if (!el || !cv || !head || !low) return
    const calm = matchMedia("(prefers-reduced-motion: reduce)")
    const map = measure()
    let stage = stageFor(1, 1, 1, 0)
    let dpr = 1
    // Read the layout: the headline and the copy decide where the car stands.
    const settle = () => {
      const r = el.getBoundingClientRect()
      const k = r.width ? el.clientWidth / r.width : 1
      const boxes = Array.from(head.querySelectorAll("[data-word]"), (n) => n.getBoundingClientRect())
      const wide = (Math.max(...boxes.map((b) => b.right)) - r.left) * k
      const left = (Math.min(...boxes.map((b) => b.left)) - r.left) * k
      const room = el.clientWidth - parseFloat(getComputedStyle(head.parentElement!).paddingRight)
      setFit((f) => {
        const next = Math.min(1, (f * (room - left)) / Math.max(1, wide - left))
        return Math.abs(next - f) < 0.004 ? f : next
      })
      stage = stageFor(el.clientWidth, el.clientHeight, (low.getBoundingClientRect().top - r.top) * k, (Math.max(...boxes.map((b) => b.bottom)) - r.top) * k)
      dpr = clamp(window.devicePixelRatio || 1, 1, 2)
    }
    const watch = (f: () => void) => {
      const ro = new ResizeObserver(f)
      ro.observe(el)
      ro.observe(low)
      head.querySelectorAll("[data-word]").forEach((n) => ro.observe(n))
      return ro
    }

    if (flat) {
      const draw = () => {
        settle()
        const l = live.current
        paintStill(cv, stage, map, dustFor(stage, number, l.texture), traceWords(head, el, stage.w, stage.h, dpr), l.c, l.ink, l.accent, l.texture, dpr)
        setReady(true)
        setAct("done")
      }
      const ro = watch(draw)
      redraw.current = draw
      return () => {
        ro.disconnect()
        redraw.current = null
      }
    }

    const gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })
    if (!gl || !gl.getExtension("OES_texture_float_linear")) {
      setFlat(true)
      return
    }
    const build = (vs: string, fs: string) => {
      const prog = gl.createProgram()!
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) {
        const s = gl.createShader(type)!
        gl.shaderSource(s, src)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn("AirbrushGradientHero:", gl.getShaderInfoLog(s))
        gl.attachShader(prog, s)
      }
      gl.linkProgram(prog)
      return gl.getProgramParameter(prog, gl.LINK_STATUS) ? prog : null
    }
    const coat = build(VERT, FRAG)
    const fleck = build(DUST_VERT, DUST_FRAG)
    if (!coat || !fleck) {
      setFlat(true)
      return
    }
    const quad = gl.createVertexArray()
    gl.bindVertexArray(quad)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const at = gl.getAttribLocation(coat, "a")
    gl.enableVertexAttribArray(at)
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0)
    const cloud = gl.createVertexArray()
    const specks = gl.createBuffer()
    gl.bindVertexArray(cloud)
    gl.bindBuffer(gl.ARRAY_BUFFER, specks)
    const home = gl.getAttribLocation(fleck, "aHome")
    const kind = gl.getAttribLocation(fleck, "aKind")
    gl.enableVertexAttribArray(home)
    gl.vertexAttribPointer(home, 2, gl.FLOAT, false, SPECK * 4, 0)
    gl.enableVertexAttribArray(kind)
    gl.vertexAttribPointer(kind, 4, gl.FLOAT, false, SPECK * 4, 8)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    // Four pictures: the wind, the words, plain noise, and the measured body.
    gl.useProgram(coat)
    const slot = (i: number, name: string, wrap: number) => {
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
      for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR)
      for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, wrap)
      gl.uniform1i(gl.getUniformLocation(coat, name), i)
    }
    slot(0, "uWind", gl.CLAMP_TO_EDGE)
    slot(1, "uWords", gl.CLAMP_TO_EDGE)
    slot(2, "uNoise", gl.REPEAT)
    let seed = 11
    const salt = new Uint8Array(512 * 512).map(() => (seed = (seed * 16807) % 2147483647) >> 13)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 512, 512, 0, gl.RED, gl.UNSIGNED_BYTE, salt)
    slot(3, "uMap", gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, MW, MH, 0, gl.RED, gl.FLOAT, map)
    const find = (prog: WebGLProgram, names: string) => Object.fromEntries(names.split(" ").map((n) => [n, gl.getUniformLocation(prog, "u" + n)]))
    const U = find(coat, "Size Burst Dpr Ground K Sx Nose Unit Time In Tex Base Mist Glow Light Ember Ink Paint")
    const D = find(fleck, "Size Burst Dpr Time In Nose Noise Words Paint Light Ember Ink")

    let air = makeAir(GW, GW)
    let cell = 1
    let raf = 0
    let last = 0
    let time = 40
    let intro = calm.matches || played.current ? 1 : 0
    // the opening waits a moment for the typeface, so nothing has to be laid out again halfway
    const typeset = () => Array.from(document.fonts).some((f) => f.family.includes("Anybody") && f.status === "loaded")
    let hold = 1.2
    let late = false
    let seen = false
    let lost = false
    let sharp = 1.75
    const CRISP = 0.72
    // the opening is all dust and moves fast: it runs lighter, and sharpens once as it sets
    let light = 1.25
    let shape = ""
    const size = () => {
      const d = Math.min(dpr, intro < CRISP ? light : sharp)
      const w = Math.round(stage.w * d)
      const h = Math.round(stage.h * d)
      if (cv.width !== w) cv.width = w
      if (cv.height !== h) cv.height = h
    }
    let count = 0
    let spent = 0
    let many = 0
    let extra = 0
    let grain = -1
    // until someone touches it, a gust passes over the car now and then
    let touched = false
    let next = 10
    let gust = 0

    const scatter = (face?: HTMLCanvasElement | null) => {
      grain = live.current.texture
      let d = dustFor(stage, number, grain)
      many = d.length / SPECK
      extra = 0
      if (intro < 1 && face) {
        // the headline is made of the same dust, until it sets
        const w = Math.ceil(stage.w)
        const h = Math.ceil(stage.h)
        const small = document.createElement("canvas")
        small.width = w
        small.height = h
        const g = small.getContext("2d", { willReadFrequently: true })!
        g.drawImage(face, 0, 0, w, h)
        const px = g.getImageData(0, 0, w, h).data
        const add: number[] = []
        let ink = 0
        for (let i = 3; i < px.length; i += 4) if (px[i] > 127) ink++
        const share = Math.min(0.3, 15000 / (ink + 1))
        for (let i = 0; i < w * h; i++) if (px[i * 4 + 3] > 127 && Math.random() < share) add.push((i % w) + Math.random(), Math.floor(i / w) + Math.random(), (0.6 + 0.6 * Math.random()) * Math.min(1.6, Math.sqrt(0.3 / share)), 0.5 + 0.5 * Math.random(), 5, 1)
        extra = add.length / SPECK
        const all = new Float32Array(d.length + add.length)
        all.set(d)
        all.set(add, d.length)
        d = all
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, specks)
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW)
    }
    const trace = () => {
      const t = traceWords(head, el, stage.w, stage.h, dpr)
      scatter(t)
      if (!t) return
      // red and green hold the soft copies, blue the sharp one
      const g = t.getContext("2d")!
      const soft = soften(t, stage.w, stage.h)
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = "source-in"
      g.fillStyle = "#00f"
      g.fillRect(0, 0, t.width, t.height)
      g.globalCompositeOperation = "lighter"
      g.drawImage(soft, 0, 0, t.width, t.height)
      gl.activeTexture(gl.TEXTURE1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t)
    }
    const draw = () => {
      if (lost) return
      const l = live.current
      const ratio = cv.width / stage.w
      gl.viewport(0, 0, cv.width, cv.height)
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, air.gw, air.gh, 0, gl.RG, gl.FLOAT, air.d)
      gl.useProgram(coat)
      gl.bindVertexArray(quad)
      gl.uniform2f(U.Size, stage.w, stage.h)
      // where the planet hangs, how big it is, and how far its dust has to travel
      const [bx, by] = [stage.w * 0.5, stage.h * 0.48]
      const burst = [bx, by, Math.min(stage.w * 0.36, stage.h * 0.31), Math.hypot(bx, Math.max(by, stage.h - by))]
      gl.uniform4fv(U.Burst, burst)
      const nums: [string, number][] = [["Dpr", ratio], ["Ground", stage.ground], ["K", stage.k], ["Sx", stage.sx], ["Nose", stage.nose], ["Unit", stage.unit], ["Time", time], ["In", intro], ["Tex", l.texture]]
      for (const [n, v] of nums) gl.uniform1f(U[n], v)
      const dyes: [string, string][] = [["Base", l.c.base], ["Mist", l.c.mist], ["Glow", l.c.glow], ["Light", l.c.light], ["Ember", l.c.ember], ["Ink", l.ink], ["Paint", l.accent]]
      for (const [n, v] of dyes) gl.uniform3fv(U[n], rgb(v))
      gl.disable(gl.BLEND)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.useProgram(fleck)
      gl.bindVertexArray(cloud)
      gl.uniform2f(D.Size, stage.w, stage.h)
      gl.uniform1f(D.Dpr, ratio)
      gl.uniform1f(D.Time, time)
      gl.uniform1f(D.In, intro)
      gl.uniform4fv(D.Burst, burst)
      gl.uniform1f(D.Nose, stage.nose)
      gl.uniform1i(D.Noise, 2)
      gl.uniform1i(D.Words, 1)
      gl.uniform3fv(D.Ink, rgb(l.ink))
      gl.uniform3fv(D.Paint, rgb(l.accent))
      gl.uniform3fv(D.Light, rgb(l.c.light))
      gl.uniform3fv(D.Ember, rgb(l.c.ember))
      gl.enable(gl.BLEND)
      gl.drawArrays(gl.POINTS, 0, many + (intro < 1 ? extra : 0))
    }
    const tick = () => {
      raf = requestAnimationFrame(tick)
      const now = performance.now()
      const gap = (now - last) / 1000
      const dt = clamp(gap, 0, 0.05)
      last = now
      time += dt * live.current.speed
      if (hold > 0) {
        hold -= dt
        if (typeset()) {
          hold = 0
          fitAll()
        }
      } else if (intro < 1) {
        const was = intro
        intro = Math.min(1, intro + dt / 5)
        if (was < CRISP && intro >= CRISP) {
          size()
          count = spent = 0
        }
        if (was < 0.68 && intro >= 0.68) setAct("done")
        if (intro === 1) {
          played.current = true
          if (late) fitAll()
        }
      }
      if (!touched && live.current.speed > 0 && (next -= dt) < 0) {
        next = 8
        gust = 1.3
      }
      if (gust > 0) {
        // it runs along the car from the nose to the near end
        const t = 1 - gust / 1.3
        const s = stage
        const push = Math.sin(Math.PI * t) * 620 * s.unit * dt
        blow(air, cell, s.nose + s.k * s.sx * mix(0.05, 0.85, t), s.ground - s.k * mix(0.28, 0.42, t), push, -push * 0.45, s.k * 0.17, push * 0.4)
        gust -= dt
      }
      stepAir(air, dt)
      draw()
      // On a dense screen with a slow graphics chip, trade a little sharpness for smooth motion.
      if (gap > 0 && gap < 0.3) {
        spent += gap
        if (++count === 40) {
          if (intro < CRISP) {
            if (spent / count > 0.024 && light > 1) {
              light = 1
              size()
              draw()
            }
          } else if (intro === 1 && spent / count > 0.0175 && Math.min(dpr, sharp) > 1.3) {
            sharp = Math.max(1.25, Math.min(dpr, sharp) - 0.25)
            size()
            draw()
          }
          count = spent = 0
        }
      }
    }
    const run = () => {
      cancelAnimationFrame(raf)
      raf = 0
      if (seen && !document.hidden && !calm.matches && !lost) {
        last = performance.now()
        raf = requestAnimationFrame(tick)
      } else {
        if (calm.matches) {
          intro = 1
          played.current = true
          setAct("done")
          air = makeAir(air.gw, air.gh)
        }
        draw()
      }
    }
    const fitAll = () => {
      if (lost) return
      // type that arrives in the middle of the opening is set once the dust is down
      late = hold <= 0 && intro > 0 && intro < 1 && stage.w === el.clientWidth && stage.h === el.clientHeight
      if (late) return
      settle()
      // several watchers report the same layout: only a real change is worth the work
      const now = [JSON.stringify(stage), dpr, typeset(), head.getBoundingClientRect().width, getComputedStyle(head).fontSize, ...Array.from(head.querySelectorAll("[data-word]"), (n) => n.getBoundingClientRect().width)].join()
      if (now === shape) return
      shape = now
      size()
      cell = stage.w / GW
      const gh = Math.max(4, Math.round(stage.h / cell))
      if (gh !== air.gh) air = makeAir(GW, gh)
      trace()
      draw()
      setReady(true)
      setAct(intro < 1 ? "open" : "done")
    }

    // Sweep through the car and it comes apart; press and it bursts. Only the speed of the
    // pointer counts, never where it rests, and the paint always finds its way back.
    let px = 0
    let py = 0
    let pt = 0
    const where = (e: PointerEvent) => {
      const r = cv.getBoundingClientRect()
      return [((e.clientX - r.left) * stage.w) / r.width, ((e.clientY - r.top) * stage.h) / r.height]
    }
    const move = (e: PointerEvent) => {
      const [x, y] = where(e)
      const now = performance.now()
      if (raf && pt && now - pt < 120) {
        const far = Math.hypot(x - px, y - py)
        const r = clamp(stage.k * 0.13, 46, 130)
        const n = Math.min(12, Math.ceil(far / (r * 0.5)))
        const k = 6.6 * Math.min(1, 200 / (far + 1))
        for (let i = 1; i <= n; i++) blow(air, cell, mix(px, x, i / n), mix(py, y, i / n), ((x - px) / n) * k, ((y - py) / n) * k, r, (far / n) * 1.2)
        if (far > 4) touched = true
      }
      px = x
      py = y
      pt = now
    }
    const press = (e: PointerEvent) => {
      const [x, y] = where(e)
      px = x
      py = y
      pt = performance.now()
      if (!raf || (e.target as Element).closest("a")) return
      touched = true
      blow(air, cell, x, y, 0, -60, clamp(stage.k * 0.24, 80, 230), 620 * clamp(stage.unit, 0.6, 1.2))
    }
    const wave = () => {
      if (raf && gust <= 0) gust = 1.3
    }
    const drop = (e: Event) => {
      e.preventDefault()
      lost = true
      cancelAnimationFrame(raf)
      setFlat(true)
    }
    const link = cta.current
    const io = new IntersectionObserver((es) => {
      seen = es[es.length - 1].isIntersecting
      run()
    })
    fitAll()
    const ro = watch(fitAll)
    io.observe(cv)
    el.addEventListener("pointermove", move, { passive: true })
    el.addEventListener("pointerdown", press, { passive: true })
    link?.addEventListener("pointerenter", wave)
    link?.addEventListener("focus", wave)
    document.addEventListener("visibilitychange", run)
    calm.addEventListener("change", run)
    cv.addEventListener("webglcontextlost", drop)
    redraw.current = () => {
      if (grain !== live.current.texture) scatter()
      if (!raf) draw()
    }
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerdown", press)
      link?.removeEventListener("pointerenter", wave)
      link?.removeEventListener("focus", wave)
      document.removeEventListener("visibilitychange", run)
      calm.removeEventListener("change", run)
      cv.removeEventListener("webglcontextlost", drop)
      redraw.current = null
    }
  }, [flat, title, number])

  const vars = {
    height,
    background: c.base,
    "--agh-ink": ink,
    "--agh-accent": accent,
    "--agh-w": Math.max(4, list.join(" ").length),
    "--agh-l": Math.max(3, ...list.map((w) => w.length)),
    "--agh-fit": fit,
  } as React.CSSProperties

  return (
    <section ref={root} className={("agh " + className).trim()} data-ready={ready ? "" : undefined} data-act={act} style={vars}>
      <link rel="stylesheet" href={FONT} />
      <style>{CSS}</style>
      <canvas key={flat ? "flat" : "gl"} ref={canvas} className="agh-cv" aria-hidden="true" data-mode={flat ? "still" : "webgl"} />
      <div className="agh-in">
        <h1 ref={words} className="agh-title">
          <span>
            {list.map((w, i) => (
              <React.Fragment key={i}>
                <b data-word="">{w}</b>
                {i < list.length - 1 ? " " : ""}
                {i < list.length - 1 ? <i /> : null}
              </React.Fragment>
            ))}
          </span>
        </h1>
        <div ref={copy} className="agh-copy">
          <p className="agh-line">{line}</p>
          <a ref={cta} className="agh-cta" href={ctaHref}>
            {ctaLabel}
          </a>
        </div>
      </div>
    </section>
  )
}
