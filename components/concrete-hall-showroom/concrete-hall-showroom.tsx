"use client"

import * as React from "react"
import * as THREE from "three"

/**
 * Concrete Hall Showroom
 *
 * A soft grey landing page that burns away, in ragged noise islands with a thin ember
 * edge, to show the room behind it: a concrete hall with steel portal frames, a glazed
 * roof and raking sun shafts. The headline goes last. One camera does everything: it is
 * already drifting toward the doorway while the page burns, then flies through the door,
 * down the hall and glides up to three framed works on the far wall, where small museum
 * labels appear as it arrives.
 *
 * The light is analytic, not shadow-mapped: every surface (and every step of a short
 * march through the air, for the shafts) projects itself up the sun ray onto the roof
 * plane and checks the same glazing bars the geometry is built from. That gives crisp,
 * baked-looking stripes whose penumbra widens with distance, and shafts that line up
 * with the bars exactly.
 *
 * Dependencies: react, three.
 */

export type ShowroomWork = { src: string; title: string; client: string; alt: string }
export type ShowroomLink = { label: string; href: string }

export type ConcreteHallShowroomProps = {
  /** Height of the frame. Give it a definite length. */
  height?: number | string
  /** One-line headline. Burns away last. */
  headline?: string
  /** The short line under the headline. */
  subline?: string
  /** Bottom-left column. */
  intro?: string
  /** Bottom-right column. */
  note?: string
  /** The one filled call to action. */
  cta?: ShowroomLink
  /** Nav links (plain text). */
  links?: ShowroomLink[]
  /** Three works for the far wall, left to right. */
  works?: ShowroomWork[]
  /** Base URL of the default prints. */
  assets?: string
  className?: string
}

const PAPER = "#716d68"
const CREAM = "#f4f0e8"
const CLAY = "#d4865e"
const INK = "#1b1714"
const LABEL = "#efebe4"

const FONT_HREF = "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"
const SERIF = '"Instrument Serif", "Iowan Old Style", Georgia, serif'
const SANS = '"Geist", "Helvetica Neue", Arial, sans-serif'
const IMG = "https://kedhar-components.pages.dev/concrete-hall-showroom/"

const DEFAULT_WORKS: ShowroomWork[] = [
  { src: "work-01.webp", title: "Project 01", client: "Client 1, 2026", alt: "A figure in white linen walks past a terracotta wall in hard sun" },
  { src: "work-02.webp", title: "Project 02", client: "Client 2, 2025", alt: "A two-tone stone vase on a rough plinth, leaf shadows on the wall" },
  { src: "work-03.webp", title: "Project 03", client: "Client 3, 2025", alt: "A spiral concrete staircase lit warm from below" },
]

// #region timeline
export const chsClamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** 0 before a, 1 after b, linear between. */
export const chsSpan = (p: number, a: number, b: number) => chsClamp((p - a) / (b - a))
export const chsLerp = (a: number, b: number, t: number) => a + (b - a) * t
export const chsEaseOut = (t: number) => 1 - Math.pow(1 - t, 3)
export const chsEaseInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const chsSine = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * chsClamp(t))
export const chsSmooth = (a: number, b: number, v: number) => { const k = chsSpan(v, a, b); return k * k * (3 - 2 * k) }
/** Frame-rate independent smoothing factor for a time constant tau (s). */
export const chsDamp = (dt: number, tau: number) => 1 - Math.exp(-dt / tau)
/** The burn: slow nucleation while the first holes open, then a rush as they merge. */
export const chsBurn = (t: number) => { const p = chsClamp(t); return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2.4) / 2 }

/** The hall, in metres. The shader's glazing bars and the steel geometry are both built from this. */
export const CHS_HALL = {
  halfW: 11, roofY: 8.5, zFront: 8, zBack: -62, zDoor: -10, doorHW: 2.4, doorH: 5.4,
  lantern: 5.5, mullStep: 1.4, mullW: 0.2, purlStep: 3, purlW: 0.16, portal: 6, rafterW: 0.42, colW: 0.36,
}
/** The works: print size in metres, their spacing, and the source pixel height we must never exceed on screen. */
export const CHS_WORKS = { printH: 2.4, aspect: 439 / 696, mat: 0.14, border: 0.05, gap: 2.5, y: 2.6, srcPx: 695 }
/** The last stretch of scroll pushes in by this much (final distance = arrival distance x PUSH). */
export const CHS_PUSH = 0.9
/** Where the camera starts: in the vestibule, facing the doorway. */
export const CHS_START = { x: 0.55, y: 1.85, z: 6.5 }

/** Scroll beats, as fractions of the track. Each one overlaps the next: there is no dead stretch. */
export const CHS_BEATS = {
  burn: [0, 0.34],
  copy: [0.03, 0.26],
  headline: [0.2, 0.4],
  drift: [0, 0.4],
  fly: [0.3, 0.92],
  labels: [0.84, 0.95],
  push: [0.92, 1],
} as const

export function chsFrameSize() {
  const W = CHS_WORKS
  return { w: W.printH * W.aspect + 2 * (W.mat + W.border), h: W.printH + 2 * (W.mat + W.border) }
}

/** Vertical field of view: 50 deg on landscape, opening up a little on portrait screens. */
export const chsVfov = (aspect: number) => (aspect >= 1 ? 50 : Math.min(70, 50 + (1 - aspect) * 40))

/**
 * Final camera distance from the far wall: the three works fit the screen with room for their
 * labels, and a print is never drawn taller than its source pixels (hPx = canvas height in device px).
 */
export function chsFitDistance(aspect: number, vfovDeg: number, hPx: number) {
  const W = CHS_WORKS, fr = chsFrameSize()
  const spanW = 2 * W.gap + fr.w
  const vh = Math.max(fr.h / 0.6, spanW / (aspect >= 1 ? 0.8 : 0.92) / aspect, (W.printH * hPx) / (W.srcPx - 15))
  return vh / (2 * Math.tan((vfovDeg * Math.PI) / 360))
}

/** Flight progress (0..1) and final push (0..1) for scroll progress p. */
export function chsFlight(p: number) {
  const B = CHS_BEATS
  const f = 0.07 * chsSpan(p, B.drift[0], B.drift[1]) + 0.93 * chsSine(chsSpan(p, B.fly[0], B.fly[1]))
  return { f, push: chsSine(chsSpan(p, B.push[0], B.push[1])) }
}

/**
 * Camera for flight progress f and push q, ending dEnd from the far wall: a gentle S through the
 * doorway, rising from eye height to the works' line. Looks at the far wall.
 */
export function chsCameraAt(f: number, q: number, dEnd: number) {
  const H = CHS_HALL, S = CHS_START
  const zArrive = H.zBack + dEnd / CHS_PUSH
  const u = chsClamp(f)
  const z = chsLerp(S.z, zArrive, u) - q * (dEnd / CHS_PUSH - dEnd)
  const x = S.x * Math.sin(Math.PI * (u * 1.5 + 0.5)) * (1 - u)
  const y = S.y + (2.3 - S.y) * chsSmooth(0.25, 1, u)
  return { x, y, z, lx: x * 0.2, ly: chsLerp(2.15, 2.3, u), lz: H.zBack }
}

/** Deterministic hash and value noise, for the order in which words and glyphs burn. */
export function chsHash(x: number, y: number) {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
export function chsNoise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const a = chsHash(ix, iy), b = chsHash(ix + 1, iy), c = chsHash(ix, iy + 1), d = chsHash(ix + 1, iy + 1)
  return chsLerp(chsLerp(a, b, ux), chsLerp(c, d, ux), uy)
}
/** The scroll window in which one piece of text burns, given its noise value n (0..1) and its beat. */
export function chsBurnWindow(n: number, beat: readonly [number, number], len = 0.06) {
  const s = beat[0] + (beat[1] - beat[0] - len) * chsClamp(n)
  return [s, s + len] as [number, number]
}
// #endregion

/* ------------------------------------------------------------------ shaders */

const ARCH_VERT = [
  "varying vec3 vW;",
  "varying vec3 vN;",
  "varying vec2 vUv;",
  "void main() {",
  "  vec4 lp = vec4(position, 1.0);",
  "  vec3 n = normal;",
  "  #ifdef USE_INSTANCING",
  "  lp = instanceMatrix * lp;",
  "  n = mat3(instanceMatrix) * n;",
  "  #endif",
  "  vec4 wp = modelMatrix * lp;",
  "  vW = wp.xyz;",
  "  vN = normalize(mat3(modelMatrix) * n);",
  "  vUv = uv;",
  "  gl_Position = projectionMatrix * viewMatrix * wp;",
  "}",
].join("\n")

const ARCH_FRAG = [
  "uniform vec3 uSun;",
  "uniform int uMode;",
  "uniform vec3 uColor;",
  "uniform sampler2D uMap;",
  "uniform float uTexScale;",
  "uniform float uSheen;",
  "uniform vec3 uWorks[3];",
  "uniform vec2 uFrame;",
  "uniform float uExposure;",
  "varying vec3 vW;",
  "varying vec3 vN;",
  "varying vec2 vUv;",
  "",
  "float pdist(float v, float s) { return abs(fract(v / s + 0.5) - 0.5) * s; }",
  "float clearOf(float d, float hw, float pen) { return smoothstep(hw - pen, hw + pen, d); }",
  "",
  "// how much direct sun reaches P: walk up the sun ray to the roof plane and test the glazing",
  "float sunVis(vec3 P) {",
  "  float t = (ROOF_Y - P.y) / uSun.y;",
  "  if (t < 0.0) return 0.0;",
  "  vec3 Q = P + uSun * t;",
  "  float pen = 0.012 + t * 0.016;",
  "  float v = smoothstep(LANTERN + pen, LANTERN - pen, abs(Q.x));",
  "  v *= smoothstep(Z_BACK + 0.3 - pen, Z_BACK + 0.3 + pen, Q.z) * smoothstep(Z_FRONT - 0.3 + pen, Z_FRONT - 0.3 - pen, Q.z);",
  "  v *= clearOf(abs(Q.z - Z_DOOR), 0.45, pen);",
  "  v *= clearOf(pdist(Q.x, MULL_STEP), MULL_W * 0.5, pen);",
  "  v *= clearOf(pdist(Q.z - Z_DOOR, PURL_STEP), PURL_W * 0.5, pen);",
  "  v *= clearOf(pdist(Q.z - Z_DOOR, PORTAL), RAFTER_W * 0.5, pen);",
  "  if (v < 0.001) return 0.0;",
  "  if (P.z < Z_DOOR - 0.2 && Q.z > Z_DOOR) {",
  "    float s = (Z_DOOR - P.z) / uSun.z;",
  "    vec3 X = P + uSun * s;",
  "    float p2 = 0.01 + s * 0.016;",
  "    v *= smoothstep(DOOR_HW + p2, DOOR_HW - p2, abs(X.x)) * smoothstep(DOOR_H + p2, DOOR_H - p2, X.y);",
  "  }",
  "  for (int k = 0; k < 2; k++) {",
  "    float c = k == 0 ? -LANTERN : LANTERN;",
  "    float s = (c - P.x) / uSun.x;",
  "    if (s > 0.05 && s < t) {",
  "      vec3 X = P + uSun * s;",
  "      v *= clearOf(pdist(X.z - Z_DOOR, PORTAL), COL_W * 0.5, 0.01 + s * 0.016);",
  "    }",
  "  }",
  "  return v;",
  "}",
  "",
  "float ign(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }",
  "",
  "vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }",
  "",
  "float rectSd(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }",
  "",
  "void main() {",
  "  vec3 P = vW;",
  "  vec3 N = normalize(vN);",
  "  vec3 V = cameraPosition - P;",
  "  float dist = length(V);",
  "  V /= dist;",
  "  vec3 albedo = uColor;",
  "  vec3 emit = vec3(0.0);",
  "  if (uMode == 0) {",
  "    vec3 an = abs(N);",
  "    vec2 uv = an.y > 0.5 ? P.xz : (an.x > 0.5 ? vec2(P.z, P.y) : P.xy);",
  "    albedo *= texture2D(uMap, uv / uTexScale).rgb;",
  "  } else if (uMode == 1) {",
  "    albedo = texture2D(uMap, vUv).rgb;",
  "  } else if (uMode == 3) {",
  "    float g = smoothstep(-LANTERN, LANTERN, P.x);",
  "    emit = mix(vec3(1.7, 1.66, 1.6), vec3(0.85, 0.98, 1.15), g);",
  "  }",
  "  // analytic ambient occlusion from the big planes",
  "  float ao = 1.0;",
  "  if (N.y < 0.5) ao *= mix(0.5, 1.0, smoothstep(0.0, 1.4, P.y));",
  "  if (N.y > -0.5) ao *= mix(0.7, 1.0, smoothstep(0.0, 1.2, ROOF_Y - P.y));",
  "  if (abs(N.x) < 0.5) ao *= mix(0.62, 1.0, smoothstep(0.0, 1.3, HALF_W - abs(P.x)));",
  "  if (abs(N.z) < 0.5) {",
  "    ao *= mix(0.6, 1.0, smoothstep(0.0, 1.3, P.z - Z_BACK));",
  "    if (abs(P.x) > DOOR_HW || P.y > DOOR_H) ao *= mix(0.66, 1.0, smoothstep(0.0, 1.1, abs(P.z - Z_DOOR)));",
  "  }",
  "  float ndl = max(dot(N, uSun), 0.0);",
  "  float sv = ndl > 0.0 ? sunVis(P + N * 0.03) : 0.0;",
  "  vec3 sunC = vec3(3.1, 2.7, 2.15);",
  "  vec3 sky = mix(vec3(0.05, 0.056, 0.066), vec3(0.12, 0.13, 0.15), N.y * 0.5 + 0.5);",
  "  // bounce from the sunlit floor onto the lower walls",
  "  float bounce = (1.0 - abs(N.y)) * (1.0 - smoothstep(0.0, 4.0, P.y)) * 0.06;",
  "  vec3 amb = (sky + vec3(0.9, 0.75, 0.6) * bounce) * ao;",
  "  // warm pools on the far wall, one per work, and their contact shadows",
  "  float spot = 0.0;",
  "  float shade = 1.0;",
  "  if (P.z < Z_BACK + 0.6) {",
  "    for (int i = 0; i < 3; i++) {",
  "      vec2 d = (P.xy - uWorks[i].xy - vec2(0.0, 0.35)) / vec2(1.7, 2.2);",
  "      spot += exp(-dot(d, d) * 1.3);",
  "      if (N.z > 0.5 && P.z < Z_BACK + 0.02) {",
  "        float sd = rectSd(P.xy - uWorks[i].xy - vec2(0.07, -0.1), uFrame * 0.5);",
  "        shade *= 1.0 - 0.55 * (1.0 - smoothstep(-0.03, 0.12, sd));",
  "      }",
  "    }",
  "  }",
  "  if (N.y > 0.5) {",
  "    for (int i = 0; i < 3; i++) {",
  "      vec2 d = vec2(P.x - uWorks[i].x, P.z - Z_BACK - 1.0) / vec2(1.4, 1.2);",
  "      spot += 0.25 * exp(-dot(d, d));",
  "    }",
  "  }",
  "  vec3 direct = sunC * ndl * sv;",
  "  if (uMode == 1) { direct *= 0.3; spot *= 0.7; }",
  "  vec3 spotC = vec3(1.25, 1.0, 0.78) * spot;",
  "  vec3 col = albedo * (direct * shade + spotC * shade + amb * mix(1.0, shade, 0.6)) + emit;",
  "  // polished floor: a soft sheen of the glazing at grazing angles",
  "  if (uSheen > 0.0) col += uSheen * pow(1.0 - max(V.y, 0.0), 5.0) * vec3(0.55, 0.6, 0.68) * ao;",
  "  // sun shafts: march the view ray and gather lit dust",
  "  float L = min(dist, 70.0);",
  "  float j = ign(gl_FragCoord.xy);",
  "  float acc = 0.0;",
  "  float stepL = L / float(STEPS);",
  "  for (int i = 0; i < STEPS; i++) {",
  "    acc += sunVis(cameraPosition - V * ((float(i) + j) * stepL));",
  "  }",
  "  float phase = 0.7 + 0.9 * pow(max(dot(-V, uSun), 0.0), 3.0);",
  "  col += vec3(1.0, 0.86, 0.68) * acc * stepL * 0.016 * phase;",
  "  // haze",
  "  col = mix(col, vec3(0.07, 0.075, 0.085), 1.0 - exp(-dist * 0.008));",
  "  col = aces(col * uExposure);",
  "  col = pow(col, vec3(1.0 / 2.2));",
  "  col += (ign(gl_FragCoord.xy + 17.0) - 0.5) / 255.0;",
  "  gl_FragColor = vec4(col, 1.0);",
  "}",
].join("\n")

const PAPER_VERT = ["void main() {", "  gl_Position = vec4(position.xy, 0.0, 1.0);", "}"].join("\n")

// Ported from noise-dissolve-reveal: fbm value noise swept by a threshold, centre first.
// Added: a charred band behind the front, a thin ember line on it, paper grain and a faint grid.
const PAPER_FRAG = [
  "uniform vec2 uRes;",
  "uniform float uProg;",
  "uniform float uDpr;",
  "uniform vec3 uPaper;",
  "float hash(vec2 p) {",
  "  p = fract(p * vec2(123.34, 456.21) + 17.3);",
  "  p += dot(p, p + 45.32);",
  "  return fract(p.x * p.y);",
  "}",
  "float noise(vec2 p) {",
  "  vec2 i = floor(p);",
  "  vec2 f = fract(p);",
  "  vec2 u = f * f * (3.0 - 2.0 * f);",
  "  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);",
  "}",
  "float fbm(vec2 p) {",
  "  float s = 0.0;",
  "  float a = 0.5;",
  "  float n = 0.0;",
  "  for (int i = 0; i < 6; i++) { s += a * noise(p); n += a; p *= 2.03; a *= 0.5; }",
  "  return s / n;",
  "}",
  "void main() {",
  "  vec2 px = gl_FragCoord.xy;",
  "  float m = min(uRes.x, uRes.y);",
  "  vec2 p = px / m;",
  "  float n = smoothstep(0.26, 0.74, fbm(p * 4.2 + 3.1));",
  "  // a smooth version of the same field, to measure distance to the front in pixels",
  "  vec2 q = p * 4.2 + 3.1;",
  "  float ns = smoothstep(0.26, 0.74, (0.5 * noise(q) + 0.25 * noise(q * 2.03) + 0.125 * noise(q * 4.12)) / 0.875);",
  "  float gpx = max(fwidth(ns), 1e-4);",
  "  n += (noise(p * 70.0) - 0.5) * 0.03;",
  "  vec2 c = (px - 0.5 * uRes) / m;",
  "  float d = clamp(length(c * vec2(0.9, 1.25)) * 1.2, 0.0, 1.0);",
  "  float bias = 0.4;",
  "  float t = mix(-0.02, 1.2, uProg);",
  "  float thr = t * (1.0 + bias) - bias * d;",
  "  float k = n - thr;",
  "  float a = smoothstep(-0.004, 0.004, k);",
  "  float px2 = k / gpx;",
  "  float scorch = 1.0 - smoothstep(0.0, 26.0 * uDpr, px2);",
  "  float ember = 1.0 - smoothstep(0.6 * uDpr, 2.2 * uDpr, px2);",
  "  vec3 col = uPaper;",
  "  col += (hash(floor(px)) - 0.5) * 0.02;",
  "  vec2 gp = px / uDpr;",
  "  vec2 gd = abs(fract(gp / 40.0 + 0.5) - 0.5) * 40.0;",
  "  float line = 1.0 - smoothstep(0.0, 0.9, min(gd.x, gd.y));",
  "  col *= 1.0 - line * 0.05;",
  "  col *= 1.0 - 0.07 * smoothstep(0.35, 1.0, length(c));",
  "  col = mix(col, col * 0.32, scorch * scorch * 0.85 * smoothstep(0.0, 0.025, uProg));",
  "  col = mix(col, vec3(1.0, 0.6, 0.28), ember * 0.95 * step(0.001, uProg));",
  "  gl_FragColor = vec4(col, a);",
  "}",
].join("\n")

/* --------------------------------------------------------- canvas textures */

/** Tileable value noise: an n x n random field upscaled with bilinear smoothing, wrapped at the edges. */
function noiseLayer(size: number, cells: number, seed: number) {
  const src = document.createElement("canvas")
  src.width = src.height = cells + 2
  const g = src.getContext("2d")
  const c = document.createElement("canvas")
  c.width = c.height = size
  const out = c.getContext("2d")
  if (!g || !out) return c
  const img = g.createImageData(cells + 2, cells + 2)
  for (let y = 0; y < cells + 2; y++) for (let x = 0; x < cells + 2; x++) {
    const v = Math.floor(255 * chsHash(((x - 1 + cells) % cells) + seed * 131, ((y - 1 + cells) % cells) + seed * 71))
    const i = (y * (cells + 2) + x) * 4
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v
    img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const k = size / cells
  out.imageSmoothingEnabled = true
  out.imageSmoothingQuality = "high"
  out.drawImage(src, -k, -k, (cells + 2) * k, (cells + 2) * k)
  return c
}

/** Precast concrete, 4 m square: mottling, panel seams, tie holes and faint streaks. */
function concreteCanvas(size: number, floor: boolean) {
  const c = document.createElement("canvas")
  c.width = c.height = size
  const g = c.getContext("2d")
  if (!g) return c
  const base = floor ? 176 : 196
  g.fillStyle = "rgb(" + base + "," + (base - 2) + "," + (base - 5) + ")"
  g.fillRect(0, 0, size, size)
  const layers = floor ? [[4, 0.32, 1], [10, 0.22, 2], [28, 0.14, 3], [90, 0.1, 4]] : [[3, 0.22, 5], [8, 0.2, 6], [24, 0.14, 7], [80, 0.1, 8]]
  for (const [cells, alpha, seed] of layers) {
    g.globalAlpha = alpha
    g.globalCompositeOperation = "overlay"
    g.drawImage(noiseLayer(size, cells, seed), 0, 0)
  }
  g.globalCompositeOperation = "source-over"
  g.globalAlpha = 1
  // fine speckle
  const im = g.getImageData(0, 0, size, size)
  for (let i = 0; i < im.data.length; i += 4) {
    const s = (chsHash(i >> 2, 977) - 0.5) * (floor ? 14 : 10)
    im.data[i] += s
    im.data[i + 1] += s
    im.data[i + 2] += s
  }
  g.putImageData(im, 0, 0)
  const m = size / 4
  if (floor) {
    // saw-cut joints every 4 m (the tile edge)
    g.fillStyle = "rgba(40,38,36,0.55)"
    g.fillRect(0, 0, size, 2)
    g.fillRect(0, 0, 2, size)
    g.fillStyle = "rgba(255,255,255,0.08)"
    g.fillRect(0, 2, size, 1)
    g.fillRect(2, 0, 1, size)
  } else {
    // panels 2 m x 1 m, seams and four tie holes each
    for (let py = 0; py < 4; py++) for (let px = 0; px < 2; px++) {
      const x0 = px * 2 * m, y0 = py * m
      g.fillStyle = "rgba(60,58,55,0.45)"
      g.fillRect(x0, y0, 2 * m, 1.5)
      g.fillRect(x0, y0, 1.5, m)
      g.fillStyle = "rgba(255,255,255,0.1)"
      g.fillRect(x0, y0 + 1.5, 2 * m, 1)
      for (const [hx, hy] of [[0.3, 0.25], [1.0, 0.25], [1.7, 0.25], [0.3, 0.75], [1.0, 0.75], [1.7, 0.75]]) {
        const cx = x0 + hx * m, cy = y0 + hy * m, r = m * 0.024
        // a faint streak running down from the hole
        const st = g.createLinearGradient(0, cy, 0, cy + m * 0.5)
        st.addColorStop(0, "rgba(70,66,60,0.12)")
        st.addColorStop(1, "rgba(70,66,60,0)")
        g.fillStyle = st
        g.fillRect(cx - r * 0.8, cy, r * 1.6, m * 0.5)
        const rg = g.createRadialGradient(cx, cy, 0, cx, cy, r * 1.8)
        rg.addColorStop(0, "rgba(25,24,22,0.95)")
        rg.addColorStop(0.5, "rgba(45,43,40,0.85)")
        rg.addColorStop(0.62, "rgba(120,116,110,0.5)")
        rg.addColorStop(1, "rgba(120,116,110,0)")
        g.fillStyle = rg
        g.beginPath()
        g.arc(cx, cy, r * 1.8, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  return c
}

/* -------------------------------------------------------------------- CSS */

const CHS_CSS = `
.chs-root { position: relative; width: 100%; overflow: hidden; font-family: var(--chs-sans); }
.chs-root *, .chs-root *::before, .chs-root *::after { box-sizing: border-box; }
.chs-scroll { position: absolute; inset: 0; overflow-y: auto; overflow-x: hidden; overscroll-behavior: contain; scrollbar-width: none; }
.chs-scroll::-webkit-scrollbar { display: none; }
.chs-track { position: relative; width: 100%; }
.chs-stage { position: sticky; top: 0; width: 100%; overflow: hidden; background: var(--chs-paper); }
.chs-canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; max-width: none; display: block; }
.chs-nav { position: absolute; top: 14px; right: var(--chs-g); z-index: 30; display: flex; align-items: center; gap: 4px; height: 38px; padding: 0 6px 0 14px; border-radius: 999px; background: rgba(24,22,20,0.46); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); color: var(--chs-cream); }
.chs-brand { font-family: var(--chs-serif); font-style: italic; font-size: 19px; line-height: 1; margin-right: 8px; color: var(--chs-cream); text-decoration: none; }
.chs-link { display: inline-flex; align-items: center; height: 30px; padding: 0 10px; border-radius: 999px; font-size: 13px; line-height: 1; color: var(--chs-cream); text-decoration: none; opacity: 0.86; transition: opacity 0.3s, background-color 0.3s; }
.chs-link:hover, .chs-link:focus-visible { opacity: 1; background: rgba(255,255,255,0.1); }
.chs-link:focus-visible, .chs-brand:focus-visible, .chs-cta:focus-visible { outline: 2px solid var(--chs-clay); outline-offset: 2px; }
.chs-hero { position: absolute; left: 0; right: 0; top: 60px; z-index: 20; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 0 var(--chs-g); text-align: center; pointer-events: none; }
.chs-h1 { margin: 0; font-family: var(--chs-serif); font-weight: 400; line-height: 1; letter-spacing: -0.02em; color: var(--chs-cream); white-space: nowrap; text-shadow: 0 2px 28px rgba(22,20,18,0.3); }
.chs-hw { display: inline-block; white-space: nowrap; }
.chs-g { display: inline-block; }
.chs-sub { margin: 0.9em 0 0; max-width: 34em; font-size: var(--chs-sub-fs); line-height: 1.5; color: var(--chs-cream); }
.chs-w { display: inline-block; }
.chs-cta { pointer-events: auto; margin-top: 22px; display: inline-flex; align-items: center; gap: 10px; height: 40px; padding: 0 20px 0 22px; border-radius: 999px; background: var(--chs-clay); color: var(--chs-ink); font-size: 14px; font-weight: 500; text-decoration: none; box-shadow: 0 10px 24px -14px rgba(40,20,8,0.6); transition: background-color 0.35s cubic-bezier(.2,.8,.2,1), box-shadow 0.35s cubic-bezier(.2,.8,.2,1); }
.chs-cta:hover { background: #e0956d; box-shadow: 0 14px 28px -14px rgba(40,20,8,0.7); }
.chs-arrow { display: inline-block; transition: transform 0.35s cubic-bezier(.2,.8,.2,1); }
.chs-cta:hover .chs-arrow { transform: translateX(3px); }
.chs-cols { position: absolute; left: var(--chs-g); right: var(--chs-g); bottom: var(--chs-b); z-index: 20; display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 2fr) minmax(0, 4fr); align-items: end; color: var(--chs-cream); pointer-events: none; }
.chs-col1 { grid-column: 1; margin: 0; max-width: 22em; font-size: var(--chs-c1-fs); line-height: 1.35; text-align: left; }
.chs-col2 { grid-column: 3; justify-self: end; margin: 0; max-width: 26em; font-size: var(--chs-c2-fs); line-height: 1.55; text-align: left; }
.chs-col2 b { display: block; margin-bottom: 6px; font-weight: 500; }
.chs-cap { position: absolute; left: 0; top: 0; z-index: 15; margin: 0; padding: 7px 9px 8px; background: var(--chs-label); color: var(--chs-ink); box-shadow: 0 6px 14px -10px rgba(0,0,0,0.6); visibility: hidden; }
.chs-cap-t { display: block; font-size: var(--chs-cap-t); font-weight: 500; line-height: 1.15; white-space: nowrap; }
.chs-cap-s { display: block; margin-top: 3px; font-size: var(--chs-cap-s); line-height: 1.2; white-space: nowrap; opacity: 0.75; }
.chs-sr { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; border: 0; }
@media (max-width: 639px) {
  .chs-cols { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); column-gap: 16px; }
  .chs-col2 { grid-column: 2; }
  .chs-link { padding: 0 7px; font-size: 12px; }
}
@media (prefers-reduced-motion: reduce) { .chs-cta, .chs-arrow, .chs-link { transition: none; } }
`

type Piece = { el: HTMLElement; s: number; e: number }

function Words({ text, cls }: { text: string; cls: string }) {
  const words = text.split(/\s+/).filter(Boolean)
  return (
    <>
      {words.map((w, i) => (
        <React.Fragment key={i}>
          <span className={cls} aria-hidden="true">{w}</span>
          {i < words.length - 1 ? " " : null}
        </React.Fragment>
      ))}
    </>
  )
}

export function ConcreteHallShowroom({
  height = "min(100svh, 900px)",
  headline = "Built to be walked into.",
  subline = "Kedhar designs and builds interfaces, sites and motion that give the work room to stand in.",
  intro = "Kedhareswer is a design engineer. Interfaces, product sites and motion, from first sketch to shipped build.",
  note = "Lately for Client 1, Client 2 and Client 3: launches, product pages and the transitions in between.",
  cta = { label: "Say hello", href: "#contact" },
  links = [
    { label: "Work", href: "#work" },
    { label: "Process", href: "#process" },
    { label: "Notes", href: "#notes" },
  ],
  works = DEFAULT_WORKS,
  assets = IMG,
  className,
}: ConcreteHallShowroomProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const scrollRef = React.useRef(null as HTMLDivElement | null)
  const trackRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const heroRef = React.useRef(null as HTMLDivElement | null)
  const h1Ref = React.useRef(null as HTMLHeadingElement | null)
  const colsRef = React.useRef(null as HTMLDivElement | null)
  const ctaRef = React.useRef(null as HTMLAnchorElement | null)
  const capRefs = React.useRef([] as (HTMLParagraphElement | null)[])

  React.useEffect(() => {
    if (typeof document === "undefined" || document.querySelector("link[data-chs-font]")) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    l.setAttribute("data-chs-font", "")
    document.head.appendChild(l)
  }, [])

  const list = works.length >= 3 ? works.slice(0, 3) : DEFAULT_WORKS
  const srcs = list.map((w) => (/^(https?:|\/|data:)/.test(w.src) ? w.src : assets + w.src))

  React.useEffect(() => {
    const root = rootRef.current, scroller = scrollRef.current, track = trackRef.current, stage = stageRef.current
    const canvas = canvasRef.current, hero = heroRef.current, h1 = h1Ref.current, cols = colsRef.current, ctaEl = ctaRef.current
    if (!root || !scroller || !track || !stage || !canvas || !hero || !h1 || !cols || !ctaEl) return
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const HALL = CHS_HALL, WK = CHS_WORKS, B = CHS_BEATS
    const frame0 = chsFrameSize()
    const workPos = [-WK.gap, 0, WK.gap].map((x) => new THREE.Vector3(x, WK.y, HALL.zBack + 0.07))

    let dirty = true
    /* ---------------- three.js: one renderer, one camera, the paper drawn last ---------------- */
    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: "high-performance" })
    } catch {
      renderer = null
    }
    const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 200)
    const scene = new THREE.Scene()
    const paperScene = new THREE.Scene()
    const ortho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const disposables: { dispose: () => void }[] = []
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const keep = (x: any) => { disposables.push(x); return x }
    const sun = new THREE.Vector3(-0.55, 0.72, 0.42).normalize()
    const shared = {
      uSun: { value: sun },
      uWorks: { value: workPos },
      uFrame: { value: new THREE.Vector2(frame0.w, frame0.h) },
      uExposure: { value: 0.9 },
    }
    const defines = {
      HALF_W: HALL.halfW.toFixed(3), ROOF_Y: HALL.roofY.toFixed(3), Z_FRONT: HALL.zFront.toFixed(3), Z_BACK: HALL.zBack.toFixed(3),
      Z_DOOR: HALL.zDoor.toFixed(3), DOOR_HW: HALL.doorHW.toFixed(3), DOOR_H: HALL.doorH.toFixed(3), LANTERN: HALL.lantern.toFixed(3),
      MULL_STEP: HALL.mullStep.toFixed(3), MULL_W: HALL.mullW.toFixed(3), PURL_STEP: HALL.purlStep.toFixed(3), PURL_W: HALL.purlW.toFixed(3),
      PORTAL: HALL.portal.toFixed(3), RAFTER_W: HALL.rafterW.toFixed(3), COL_W: HALL.colW.toFixed(3), STEPS: 16,
    }
    const blank: THREE.DataTexture = keep(new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1))
    blank.needsUpdate = true
    const mat = (mode: number, color: string, map: THREE.Texture | null = null, texScale = 4, sheen = 0): THREE.ShaderMaterial =>
      keep(new THREE.ShaderMaterial({
        defines,
        uniforms: {
          ...shared,
          uMode: { value: mode },
          uColor: { value: new THREE.Color(color) },
          uMap: { value: map || blank },
          uTexScale: { value: texScale },
          uSheen: { value: sheen },
        },
        vertexShader: ARCH_VERT,
        fragmentShader: ARCH_FRAG,
      }))

    let paperMat: THREE.ShaderMaterial | null = null
    if (renderer) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
      renderer.setClearColor(new THREE.Color(PAPER), 1)
      renderer.autoClear = false
      const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy())
      const canvasTex = (cv: HTMLCanvasElement) => {
        const t: THREE.CanvasTexture = keep(new THREE.CanvasTexture(cv))
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = aniso
        t.minFilter = THREE.LinearMipmapLinearFilter
        t.magFilter = THREE.LinearFilter
        return t
      }
      const wallTex = canvasTex(concreteCanvas(1024, false))
      const floorTex = canvasTex(concreteCanvas(1024, true))
      const mWall = mat(0, "#b9b7b3", wallTex, 4.8)
      const mFloor = mat(0, "#8f8d8a", floorTex, 4, 0.12)
      const mCeil = mat(2, "#2a2927")
      const mSteel = mat(2, "#3c4854")
      const mGlass = mat(3, "#000000")
      const mFrame = mat(2, "#1d1b19")
      const mMat = mat(2, "#ece8e0")
      const unit: THREE.BoxGeometry = keep(new THREE.BoxGeometry(1, 1, 1))
      const plane: THREE.PlaneGeometry = keep(new THREE.PlaneGeometry(1, 1))
      const box = (m: THREE.Material, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number) => {
        const mesh = new THREE.Mesh(unit, m)
        mesh.position.set(cx, cy, cz)
        mesh.scale.set(sx, sy, sz)
        scene.add(mesh)
        return mesh
      }
      const len = HALL.zFront - HALL.zBack, zMid = (HALL.zFront + HALL.zBack) / 2
      // floor, walls, the aisle ceilings
      const floor = new THREE.Mesh(plane, mFloor)
      floor.rotation.x = -Math.PI / 2
      floor.scale.set(HALL.halfW * 2, len, 1)
      floor.position.set(0, 0, zMid)
      scene.add(floor)
      box(mWall, -HALL.halfW - 0.2, HALL.roofY / 2, zMid, 0.4, HALL.roofY, len)
      box(mWall, HALL.halfW + 0.2, HALL.roofY / 2, zMid, 0.4, HALL.roofY, len)
      box(mWall, 0, HALL.roofY / 2, HALL.zBack - 0.2, HALL.halfW * 2 + 0.8, HALL.roofY, 0.4)
      box(mCeil, -(HALL.lantern + HALL.halfW) / 2, HALL.roofY + 0.1, zMid, HALL.halfW - HALL.lantern, 0.2, len)
      box(mCeil, (HALL.lantern + HALL.halfW) / 2, HALL.roofY + 0.1, zMid, HALL.halfW - HALL.lantern, 0.2, len)
      // the partition: the door is the hand-off from page to room
      const sideW = HALL.halfW - HALL.doorHW
      box(mWall, -(HALL.doorHW + sideW / 2), HALL.roofY / 2, HALL.zDoor, sideW, HALL.roofY, 0.4)
      box(mWall, HALL.doorHW + sideW / 2, HALL.roofY / 2, HALL.zDoor, sideW, HALL.roofY, 0.4)
      box(mWall, 0, (HALL.doorH + HALL.roofY) / 2, HALL.zDoor, HALL.doorHW * 2, HALL.roofY - HALL.doorH, 0.4)
      // glazing
      const glass = new THREE.Mesh(plane, mGlass)
      glass.rotation.x = Math.PI / 2
      glass.scale.set(HALL.lantern * 2, len, 1)
      glass.position.set(0, HALL.roofY + 0.05, zMid)
      scene.add(glass)
      // steel: mullions, purlins, portal rafters and columns, as one instanced mesh
      const bars: number[][] = []
      for (let k = -Math.floor(HALL.lantern / HALL.mullStep); k * HALL.mullStep <= HALL.lantern - 0.3; k++)
        bars.push([k * HALL.mullStep, HALL.roofY - 0.06, zMid, HALL.mullW, 0.12, len])
      bars.push([-HALL.lantern, HALL.roofY - 0.25, zMid, 0.4, 0.5, len], [HALL.lantern, HALL.roofY - 0.25, zMid, 0.4, 0.5, len])
      for (let z = HALL.zDoor + Math.ceil((HALL.zBack - HALL.zDoor) / HALL.purlStep) * HALL.purlStep; z < HALL.zFront; z += HALL.purlStep)
        if (Math.abs(z - HALL.zDoor) > 0.1) bars.push([0, HALL.roofY - 0.16, z, HALL.lantern * 2, 0.12, HALL.purlW])
      for (let z = HALL.zDoor + Math.ceil((HALL.zBack + 0.5 - HALL.zDoor) / HALL.portal) * HALL.portal; z < HALL.zFront - 0.5; z += HALL.portal) {
        bars.push([0, HALL.roofY - 0.35, z, HALL.halfW * 2, 0.7, HALL.rafterW])
        if (Math.abs(z - HALL.zDoor) > 0.1) {
          bars.push([-HALL.lantern, HALL.roofY / 2, z, HALL.colW, HALL.roofY, HALL.colW])
          bars.push([HALL.lantern, HALL.roofY / 2, z, HALL.colW, HALL.roofY, HALL.colW])
        }
      }
      const steel = new THREE.InstancedMesh(unit, mSteel, bars.length)
      const m4 = new THREE.Matrix4()
      bars.forEach((b, i) => {
        m4.makeScale(b[3], b[4], b[5])
        m4.setPosition(b[0], b[1], b[2])
        steel.setMatrixAt(i, m4)
      })
      steel.instanceMatrix.needsUpdate = true
      scene.add(steel)
      disposables.push(steel)
      // the works: frame, mat, print
      const loader = new THREE.TextureLoader()
      loader.setCrossOrigin("anonymous")
      const pw = WK.printH * WK.aspect
      srcs.forEach((src, i) => {
        const tex: THREE.Texture = keep(loader.load(src, () => { dirty = true }))
        tex.colorSpace = THREE.SRGBColorSpace
        tex.anisotropy = aniso
        tex.minFilter = THREE.LinearMipmapLinearFilter
        tex.magFilter = THREE.LinearFilter
        const wp = workPos[i]
        box(mFrame, wp.x, wp.y, HALL.zBack + 0.035, frame0.w, frame0.h, 0.07)
        const mt = new THREE.Mesh(plane, mMat)
        mt.scale.set(frame0.w - 2 * WK.border, frame0.h - 2 * WK.border, 1)
        mt.position.set(wp.x, wp.y, HALL.zBack + 0.072)
        scene.add(mt)
        const pr = new THREE.Mesh(plane, mat(1, "#ffffff", tex))
        pr.scale.set(pw, WK.printH, 1)
        pr.position.set(wp.x, wp.y, HALL.zBack + 0.076)
        scene.add(pr)
      })
      // the paper
      // the paper shader writes display (sRGB) values directly, like the CSS behind it
      paperMat = keep(new THREE.ShaderMaterial({
        uniforms: {
          uRes: { value: new THREE.Vector2(1, 1) },
          uProg: { value: 0 },
          uDpr: { value: 1 },
          uPaper: { value: new THREE.Vector3(parseInt(PAPER.slice(1, 3), 16) / 255, parseInt(PAPER.slice(3, 5), 16) / 255, parseInt(PAPER.slice(5, 7), 16) / 255) },
        },
        vertexShader: PAPER_VERT,
        fragmentShader: PAPER_FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }))
      paperScene.add(new THREE.Mesh(keep(new THREE.PlaneGeometry(2, 2)), paperMat as THREE.ShaderMaterial))
      root.setAttribute("data-chs-gl", "")
    }

    /* ---------------- DOM pieces that burn ---------------- */
    let glyphs: Piece[] = [], copy: Piece[] = []
    const caps = capRefs.current.filter(Boolean) as HTMLParagraphElement[]

    let W = 1, H = 1, dEnd = 6, vfov = 50, dpr = 1
    const layout = () => {
      const r = stage.getBoundingClientRect()
      W = Math.max(1, r.width)
      H = Math.max(1, r.height)
      const G = W < 640 ? 16 : W < 1100 ? 24 : 32
      root.style.setProperty("--chs-g", G + "px")
      root.style.setProperty("--chs-b", Math.max(G, 60) + "px")
      root.style.setProperty("--chs-sub-fs", (W < 640 ? 14 : W < 1100 ? 15 : 17) + "px")
      root.style.setProperty("--chs-c1-fs", (W < 640 ? 13 : W < 1100 ? 15 : 18) + "px")
      root.style.setProperty("--chs-c2-fs", (W < 640 ? 12 : 13) + "px")
      root.style.setProperty("--chs-cap-t", (W < 640 ? 11 : 13) + "px")
      root.style.setProperty("--chs-cap-s", (W < 640 ? 10 : 12) + "px")
      track.style.height = H * 7 + "px"
      // the headline spans most of the width on one line
      h1.style.fontSize = "100px"
      const w0 = h1.scrollWidth || 600
      const fs = Math.min(((W - G * 2) * (W < 640 ? 0.98 : 0.86) * 100) / w0, H * 0.22)
      h1.style.fontSize = fs.toFixed(2) + "px"
      hero.style.top = "60px"
      hero.style.bottom = Math.max(G, 60) + cols.offsetHeight + 12 + "px"
      // burn order: noise sampled at each piece's centre (screen-relative, so it reads as one field)
      const sr = stage.getBoundingClientRect()
      const sample = (el: HTMLElement) => {
        const b = el.getBoundingClientRect()
        return chsNoise(((b.left + b.width / 2 - sr.left) / W) * 13, ((b.top + b.height / 2 - sr.top) / H) * 9)
      }
      glyphs = Array.from(h1.querySelectorAll(".chs-g")).map((el) => {
        const [s, e] = chsBurnWindow(sample(el as HTMLElement), B.headline, 0.05)
        return { el: el as HTMLElement, s, e }
      })
      copy = (Array.from(stage.querySelectorAll(".chs-w")) as HTMLElement[]).map((el) => {
        const [s, e] = chsBurnWindow(sample(el), B.copy, 0.05)
        return { el, s, e }
      })
      const [cs, ce] = chsBurnWindow(sample(ctaEl), [B.headline[0], B.headline[1]], 0.06)
      copy.push({ el: ctaEl, s: cs, e: ce })
      // camera
      const aspect = W / H
      vfov = chsVfov(aspect)
      camera.fov = vfov
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      if (renderer) {
        dpr = renderer.getPixelRatio()
        renderer.setSize(W, H, false)
        if (paperMat) {
          paperMat.uniforms.uRes.value.set(Math.round(W * dpr), Math.round(H * dpr))
          paperMat.uniforms.uDpr.value = dpr
        }
      }
      dEnd = chsFitDistance(aspect, vfov, H)
      dirty = true
    }
    const ro = new ResizeObserver(layout)
    ro.observe(stage)
    layout()
    let alive = true
    if (document.fonts) document.fonts.ready.then(() => { if (alive) layout() })

    let target = 0, p = 0, last = performance.now(), raf = 0, visible = true
    const cam = { x: CHS_START.x, y: CHS_START.y, z: CHS_START.z, lx: 0, ly: 2.2, lz: HALL.zBack }
    let camInit = false
    const onScroll = () => {
      const max = scroller.scrollHeight - scroller.clientHeight
      target = max > 0 ? scroller.scrollTop / max : 0
    }
    scroller.addEventListener("scroll", onScroll, { passive: true })
    onScroll()

    const v3 = new THREE.Vector3()
    const project = (x: number, y: number, z: number) => {
      v3.set(x, y, z).project(camera)
      return { x: (v3.x * 0.5 + 0.5) * W, y: (-v3.y * 0.5 + 0.5) * H, front: v3.z < 1 }
    }
    const fade = (pc: Piece, t: number) => {
      const k = chsSpan(t, pc.s, pc.e)
      const o = 1 - k
      pc.el.style.opacity = o.toFixed(3)
      pc.el.style.visibility = o <= 0.001 ? "hidden" : "visible"
      // a glyph warms as it goes, like the paper's ember edge
      if (pc.el.classList.contains("chs-g")) pc.el.style.color = k > 0 && k < 1 ? "rgb(255," + Math.round(240 - 70 * Math.sin(Math.PI * k)) + "," + Math.round(232 - 120 * Math.sin(Math.PI * k)) + ")" : ""
    }
    let lastP = -1

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      p = still ? target : p + (target - p) * chsDamp(dt, 0.22)
      if (Math.abs(target - p) < 1e-5) p = target

      // camera: scroll picks a point on the path, the camera glides after it
      const fl = chsFlight(p)
      const c = chsCameraAt(fl.f, fl.push, dEnd)
      const k = still || !camInit ? 1 : chsDamp(dt, 0.16)
      camInit = true
      let moved = 0
      for (const key of ["x", "y", "z", "lx", "ly", "lz"] as const) {
        const d = (c[key] - cam[key]) * k
        cam[key] += d
        moved += Math.abs(d)
      }
      camera.position.set(cam.x, cam.y, cam.z)
      camera.lookAt(cam.lx, cam.ly, cam.lz)
      camera.updateMatrixWorld()

      // the hero burns: words, then the headline glyph by glyph, then the CTA
      if (p !== lastP) {
        for (const pc of copy) fade(pc, p)
        for (const pc of glyphs) fade(pc, p)
        ctaEl.style.pointerEvents = p > B.headline[0] ? "none" : ""
      }

      // museum labels: projected under each frame's left edge, appearing as the camera arrives
      caps.forEach((el, i) => {
        if (!renderer) { el.style.visibility = "hidden"; return }
        const wp = workPos[i]
        const a = project(wp.x - frame0.w / 2, wp.y - frame0.h / 2, wp.z)
        const b = project(wp.x + frame0.w / 2, wp.y - frame0.h / 2, wp.z)
        const t = chsEaseOut(chsSpan(p, B.labels[0] + i * 0.025, B.labels[0] + i * 0.025 + 0.06))
        const ok = a.front && t > 0 && a.x > -1 && b.x < W + 1
        el.style.visibility = ok ? "visible" : "hidden"
        if (!ok) return
        el.style.opacity = t.toFixed(3)
        el.style.transform = "translate3d(" + a.x.toFixed(1) + "px," + (a.y + 10 + (1 - t) * 10).toFixed(1) + "px,0)"
      })

      if (renderer && (dirty || moved > 1e-5 || p !== lastP)) {
        const burn = chsBurn(chsSpan(p, B.burn[0], B.burn[1]))
        renderer.clear()
        // under an unbroken page there is nothing to see, so skip the hall
        // the room is dimmer while the copy still sits over it, and comes up as you step in
        shared.uExposure.value = chsLerp(0.66, 0.9, chsSmooth(B.headline[0], B.fly[0] + 0.12, p))
        if (burn > 0) renderer.render(scene, camera)
        if (paperMat && burn < 1) {
          paperMat.uniforms.uProg.value = burn
          renderer.render(paperScene, ortho)
        }
        dirty = false
      }
      lastP = p
      raf = visible ? requestAnimationFrame(frame) : 0
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible && !raf) {
        last = performance.now()
        raf = requestAnimationFrame(frame)
      }
    })
    io.observe(root)
    raf = requestAnimationFrame(frame)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      scroller.removeEventListener("scroll", onScroll)
      disposables.forEach((d) => d.dispose())
      scene.clear()
      paperScene.clear()
      if (renderer) renderer.dispose()
      root.removeAttribute("data-chs-gl")
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [srcs.join("|"), headline, subline, intro, note])

  return (
    <div
      ref={rootRef}
      className={"chs-root" + (className ? " " + className : "")}
      style={{
        height,
        background: PAPER,
        color: CREAM,
        ["--chs-paper" as string]: PAPER,
        ["--chs-cream" as string]: CREAM,
        ["--chs-clay" as string]: CLAY,
        ["--chs-ink" as string]: INK,
        ["--chs-label" as string]: LABEL,
        ["--chs-serif" as string]: SERIF,
        ["--chs-sans" as string]: SANS,
      }}
      data-audit-noscroll=""
    >
      <style>{CHS_CSS}</style>
      <div ref={scrollRef} className="chs-scroll" data-chs-scroller="">
        <div ref={trackRef} className="chs-track" style={{ height: "700%" }}>
          <div ref={stageRef} className="chs-stage" style={{ height }}>
            <canvas ref={canvasRef} className="chs-canvas" role="img" aria-label="A concrete hall with a glazed roof and raking sun, three framed works on the far wall" style={{ maxWidth: "none" }} />

            <nav className="chs-nav" aria-label="Main">
              <a className="chs-brand" href="#top">Kedhar</a>
              {links.map((l) => (
                <a key={l.href} className="chs-link" href={l.href}>{l.label}</a>
              ))}
            </nav>

            <div ref={heroRef} className="chs-hero">
              <h1 ref={h1Ref} className="chs-h1">
                <span className="chs-sr">{headline}</span>
                {headline.split(" ").map((w, i, all) => (
                  <React.Fragment key={i}>
                    <span className="chs-hw" aria-hidden="true">
                      {Array.from(w).map((ch, j) => <span key={j} className="chs-g">{ch}</span>)}
                    </span>
                    {i < all.length - 1 ? " " : null}
                  </React.Fragment>
                ))}
              </h1>
              <p className="chs-sub">
                <span className="chs-sr">{subline}</span>
                <Words text={subline} cls="chs-w" />
              </p>
              <a ref={ctaRef} className="chs-cta" href={cta.href}>
                {cta.label}
                <span className="chs-arrow" aria-hidden="true">&rarr;</span>
              </a>
            </div>

            <div ref={colsRef} className="chs-cols">
              <p className="chs-col1">
                <span className="chs-sr">{intro}</span>
                <Words text={intro} cls="chs-w" />
              </p>
              <p className="chs-col2">
                <span className="chs-sr">{note}</span>
                <Words text={note} cls="chs-w" />
              </p>
            </div>

            {list.map((w, i) => (
              <p key={i} ref={(el) => { capRefs.current[i] = el }} className="chs-cap">
                <span className="chs-cap-t">{w.title}</span>
                <span className="chs-cap-s">{w.client}</span>
              </p>
            ))}
            <ul className="chs-sr">
              {list.map((w, i) => <li key={i}>{w.title}, {w.client}: {w.alt}</li>)}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default ConcreteHallShowroom
