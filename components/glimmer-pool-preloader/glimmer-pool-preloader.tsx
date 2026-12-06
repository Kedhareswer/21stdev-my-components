"use client"

import * as React from "react"
import * as THREE from "three"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"

/**
 * Glimmer Pool Preloader
 *
 * A fountain of coloured light over a black lacquer floor, seen through a real lens.
 * While the page loads, sparks rain down and spread a pool of light across the floor,
 * and the count glows up out of the lacquer. At 100 every spark is drawn into the
 * wordmark while still out of focus. Then the focus pulls onto it and the word
 * resolves into sharp points of light. Then it bursts toward the camera, the lens
 * opens wide, and the light washes out into the page.
 */

export type GlimmerPoolPreloaderProps = {
  /** Any CSS length. Defaults to the small viewport height. */
  height?: string | number
  /** The word the light writes at 100%. */
  word?: string
  /** One quiet line under the word once it is in focus. */
  caption?: string
  /** Spark colours, picked at random along this gradient. */
  palette?: string[]
  /** Seconds a simulated load takes when `progress` is not given. */
  duration?: number
  /** Controlled load, 0–100. Leave undefined to simulate one. */
  progress?: number
  /** Play again and again (the default). Set false to reveal `children` once. */
  loop?: boolean
  /** Called once the light has washed out, when `loop` is false. */
  onComplete?: () => void
  /** The page under the preloader, revealed when `loop` is false. */
  children?: React.ReactNode
  className?: string
  style?: React.CSSProperties
}

const SERIF_STACK = '"Fraunces", "Playfair Display", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
const MONO_STACK = '"JetBrains Mono", "SF Mono", ui-monospace, Menlo, Consolas, monospace'
const INK = "#07060a"
const DEFAULT_PALETTE = ["#ff6f61", "#ffb86b", "#fff1c9", "#7ad7ff"]

// #region helpers
export function gpClamp(v: number, a: number, b: number) {
  return v < a ? a : v > b ? b : v
}
export function gpSmooth(t: number) {
  const x = gpClamp(t, 0, 1)
  return x * x * (3 - 2 * x)
}
export function gpEaseInOut(t: number) {
  const x = gpClamp(t, 0, 1)
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
}
export function gpEaseOut(t: number) {
  const x = gpClamp(t, 0, 1)
  return 1 - Math.pow(1 - x, 3)
}

/** A simulated load: quick at first, a couple of soft stalls, never past 100. */
export function gpSimulated(t: number, duration: number) {
  const u = gpClamp(t / Math.max(0.5, duration), 0, 1)
  const stall = 0.035 * Math.sin(u * Math.PI * 3)
  return gpClamp(100 * (gpEaseOut(u) * 0.94 + u * 0.06 + stall * (1 - u)), 0, 100)
}

/** Camera distance that fits `width` world units into `share` of the frame width. */
export function gpFitDistance(width: number, aspect: number, fovDeg: number, share: number) {
  const tanHalf = Math.tan((fovDeg * Math.PI) / 360)
  return width / (share * 2 * tanHalf * Math.max(0.2, aspect))
}

/** Scene scale: portrait frames sit farther away, so the fountain grows to stay legible. */
export function gpSceneScale(distance: number, base: number) {
  return Math.pow(gpClamp(distance / base, 1, 3.4), 0.72)
}

/**
 * Points on the filled pixels of an alpha mask, on a jittered grid, as [x, y] in
 * 0..1 of the mask (y down). `step` is the grid pitch in pixels.
 */
export function gpSample(alpha: Uint8ClampedArray, w: number, h: number, step: number, seed: number) {
  const out: number[] = []
  let s = seed >>> 0 || 1
  const rnd = () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return (s >>> 0) / 4294967296
  }
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      const jx = x + (rnd() - 0.5) * step * 0.9
      const jy = y + (rnd() - 0.5) * step * 0.9
      const px = Math.min(w - 1, Math.max(0, Math.round(jx)))
      const py = Math.min(h - 1, Math.max(0, Math.round(jy)))
      if (alpha[(py * w + px) * 4 + 3] > 140) out.push(px / w, py / h)
    }
  }
  return out
}

/** The grid pitch that lands near `want` points on a mask with `filled` lit pixels. */
export function gpStepFor(filled: number, want: number) {
  return Math.max(1, Math.sqrt(filled / Math.max(1, want)))
}

/** Three digits, zero padded: 7 → "007". */
export function gpCount(v: number) {
  return String(Math.round(gpClamp(v, 0, 100))).padStart(3, "0")
}
// #endregion

// ---------------------------------------------------------------- shaders

const SPARK_VERT = /* glsl */ `
attribute vec4 aPos;   // xyz, radius
attribute vec4 aLook;  // brightness, phase
attribute vec3 aCol;
uniform float uTime;
uniform float uFocus;
uniform float uAperture;
uniform float uPixel;
uniform float uBright;
uniform float uDrift;
uniform float uMirror;
uniform float uRough;
uniform float uShine;
uniform float uDeep;
uniform float uMaxDisc;
varying vec2 vQ;
varying float vGain;
varying float vSharp;
varying vec3 vCol;
void main() {
  if (aLook.x <= 0.0 || aPos.w <= 0.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float ph = aLook.y * 6.2832;
  vec3 sway = vec3(sin(ph + uTime * 0.31), sin(ph * 2.3 + uTime * 0.22) * 0.5, cos(ph * 1.7 + uTime * 0.27)) * uDrift;
  vec3 c = aPos.xyz + sway;
  if (uMirror > 0.5) c.y = -c.y;
  vec4 mv = viewMatrix * vec4(c, 1.0);
  float depth = max(-mv.z, 0.05);
  // circle of confusion: a point of light away from the focus plane spreads into a disc
  float coc = uAperture * abs(depth - uFocus);
  float px = depth * uPixel * 0.6;
  float soft2 = coc * coc + px * px;
  if (uMirror > 0.5) soft2 += pow((aPos.y + sway.y) * uRough, 2.0);
  float r0 = aPos.w;
  float eb = min(sqrt(r0 * r0 + soft2), depth * uMaxDisc);
  float sharp = clamp(r0 / eb, 0.0, 1.0);
  float reach = mix(1.25, 2.6, sharp);
  mv.xy += position.xy * eb * reach;
  gl_Position = projectionMatrix * mv;
  vQ = position.xy * reach;
  // the same light over a wider disc is dimmer
  float gain = (r0 * r0) / (eb * eb) * aLook.x * uBright;
  if (uMirror > 0.5) {
    vec3 toEye = normalize(c - cameraPosition);
    float glance = pow(1.0 - abs(toEye.y), 4.0);
    gain *= mix(1.0, glance, 0.55) * exp(-abs(c.y) * uDeep) * uShine;
  }
  vGain = gain;
  vSharp = sharp;
  vCol = aCol;
}
`

const SPARK_FRAG = /* glsl */ `
uniform float uRim;
uniform float uHalo;
varying vec2 vQ;
varying float vGain;
varying float vSharp;
varying vec3 vCol;
void main() {
  float t = length(vQ);
  float edge = mix(0.09, 0.45, vSharp);
  float disc = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, t);
  float rim = 1.0 + smoothstep(0.55, 1.0, t) * uRim * (1.0 - vSharp);
  float halo = exp(-0.9 * t * t) * uHalo * vSharp;
  vec3 rgb = vCol * (disc * rim + 0.22 * halo) * vGain;
  gl_FragColor = vec4(rgb, 1.0);
}
`

const COUNT_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const COUNT_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uAlpha;
uniform vec3 uTint;
varying vec2 vUv;
void main() {
  float a = texture2D(uMap, vUv).r;
  gl_FragColor = vec4(uTint * a * uAlpha, 1.0);
}
`

const SCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

// Above + the floor: where each pixel's ray meets the lacquer, the reflection is bent by a
// slow ripple and weighted by a mottled sheen. A thin glint marks the horizon.
const FLOOR_FRAG = /* glsl */ `
uniform sampler2D uAbove;
uniform sampler2D uBelow;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform vec3 uEye;
uniform float uTime;
uniform float uGlint;
uniform float uScale;
uniform vec3 uSheen;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
// two smooth octaves for the ripple, so reflections bend without jagging
float swell(vec2 p) { return noise(p) * 0.65 + noise(p * 2.1 + 5.3) * 0.35; }
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}
void main() {
  vec3 above = texture2D(uAbove, vUv).rgb;
  vec4 v = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dir = normalize((uCamWorld * vec4(v.xyz / v.w, 0.0)).xyz);
  float below = smoothstep(0.0, -0.004, dir.y);
  vec3 rgb = above;
  if (below > 0.0) {
    float t = uEye.y / max(-dir.y, 1e-4);
    vec2 at = (uEye.xz + dir.xz * t) / uScale;
    vec2 q = at * vec2(0.9, 1.6) + vec2(0.0, uTime * 0.05);
    float e = 0.08;
    vec2 n = vec2(swell(q + vec2(e, 0.0)) - swell(q - vec2(e, 0.0)), swell(q + vec2(0.0, e)) - swell(q - vec2(0.0, e))) / (2.0 * e);
    float near = exp(-t * 0.018 / uScale);
    vec2 bend = vec2(n.x * 0.004, n.y * 0.004) * near;
    // far off the mottle would alias into stripes, so it evens out toward the horizon
    float mottle = mix(0.78, 0.55 + 0.45 * smoothstep(0.28, 0.72, fbm(at * 0.32 + 3.0)), near);
    vec3 refl = texture2D(uBelow, vUv + bend).rgb * mottle;
    float sheen = exp(dir.y * 40.0) * 0.025 * mottle;
    rgb += (refl + uSheen * sheen) * below;
  }
  // the horizon glint opens from the centre outward
  float hx = abs(vUv.x - 0.5) * 2.0;
  float open = 1.0 - smoothstep(uGlint - 0.25, uGlint, hx);
  rgb += uSheen * exp(-abs(dir.y) * 1400.0) * open * 0.45 * step(0.001, uGlint);
  gl_FragColor = vec4(rgb, 1.0);
}
`

// Film-like response: every channel saturates on its own, mixed with a curve that keeps
// the hue. Then the wash, a soft vignette, the ink floor, sRGB and a grain of dither.
const FINISH_FRAG = /* glsl */ `
uniform sampler2D uComp;
uniform float uExposure;
uniform float uWash;
uniform vec3 uWashCol;
uniform vec3 uInk;
uniform float uAspect;
uniform float uTime;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uComp, vUv).rgb * uExposure;
  vec3 each = 1.0 - exp(-c);
  float m = max(max(c.r, c.g), max(c.b, 1e-5));
  vec3 kept = c / m * (1.0 - exp(-m));
  c = mix(kept, each, 0.35);
  vec2 d = (vUv - 0.5) * vec2(uAspect, 1.0);
  c *= mix(1.0, smoothstep(1.15, 0.25, length(d)), 0.5);
  c = c + uInk * (1.0 - c);
  c = mix(c, uWashCol, uWash);
  c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float g = fract(sin(dot(gl_FragCoord.xy + uTime * 61.0, vec2(12.9898, 78.233))) * 43758.5453);
  gl_FragColor = vec4(c + (g - 0.5) / 255.0, 1.0);
}
`

// ---------------------------------------------------------------- engine

type Phase = "dark" | "load" | "gather" | "focus" | "hold" | "burst" | "rest" | "done"

type EngineOptions = {
  word: string
  palette: string[]
  loop: boolean
  still: boolean
  onPhase: (p: Phase) => void
  onCount: (v: number) => void
  onDone: () => void
}

const FOV = 24
const WORD_W = 7.2
const BASE_DIST = 15

type Engine = {
  setProgress: (v: number | null) => void
  setDuration: (d: number) => void
  skip: () => void
  dispose: () => void
}

function createEngine(canvas: HTMLCanvasElement, host: HTMLElement, o: EngineOptions): Engine {
  // the drawing buffer is kept so page captures (cover shots, screenshots) see the frame
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true })
  gl.autoClear = true
  gl.setClearColor(0x000000, 1)
  const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2)

  let W = Math.max(1, host.clientWidth)
  let H = Math.max(1, host.clientHeight)
  const small = W * H < 520000 || W < 640
  const MAX = small ? 5000 : 12000
  const WANT_WORD = small ? 2600 : 4600

  // -- particles: one instanced quad, the state lives on the CPU
  const aPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)
  const aLook = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4).setUsage(THREE.DynamicDrawUsage)
  const aCol = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage)
  const geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute("position", new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0), 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  geo.setAttribute("aPos", aPos)
  geo.setAttribute("aLook", aLook)
  geo.setAttribute("aCol", aCol)
  geo.instanceCount = MAX

  const shared = {
    uTime: { value: 0 },
    uFocus: { value: 15 },
    uAperture: { value: 0.03 },
    uPixel: { value: 0.001 },
    uBright: { value: 1.7 },
    uDrift: { value: 0 },
    uRough: { value: 0.3 },
    uShine: { value: 0 },
    uDeep: { value: 0.85 },
    uMaxDisc: { value: 0.09 },
    uRim: { value: 0.55 },
    uHalo: { value: 0.5 },
  }
  const sparkMat = (mirror: boolean) =>
    new THREE.ShaderMaterial({
      vertexShader: SPARK_VERT,
      fragmentShader: SPARK_FRAG,
      uniforms: { ...shared, uMirror: { value: mirror ? 1 : 0 } },
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneFactor,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      side: THREE.DoubleSide,
    })
  const upMat = sparkMat(false)
  const downMat = sparkMat(true)
  const up = new THREE.Mesh(geo, upMat)
  const down = new THREE.Mesh(geo, downMat)
  up.frustumCulled = down.frustumCulled = false
  const scene = new THREE.Scene()
  const mirror = new THREE.Scene()
  scene.add(up)
  mirror.add(down)

  // -- the count, lit only in the lacquer
  const countCanvas = document.createElement("canvas")
  countCanvas.width = 1024
  countCanvas.height = 400
  const countCtx = countCanvas.getContext("2d")
  const countTex = new THREE.CanvasTexture(countCanvas)
  countTex.minFilter = THREE.LinearFilter
  countTex.generateMipmaps = false
  const countMat = new THREE.ShaderMaterial({
    vertexShader: COUNT_VERT,
    fragmentShader: COUNT_FRAG,
    uniforms: { uMap: { value: countTex }, uAlpha: { value: 0 }, uTint: { value: new THREE.Color("#ffe2b0") } },
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    side: THREE.DoubleSide,
  })
  const countMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 400 / 1024), countMat)
  mirror.add(countMesh)
  let shownCount = ""
  function paintCount(v: number) {
    const s = gpCount(v)
    if (s === shownCount || !countCtx) return
    shownCount = s
    const c = countCtx
    c.clearRect(0, 0, 1024, 400)
    c.fillStyle = "#fff"
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.font = 'italic 400 300px ' + SERIF_STACK
    c.filter = "blur(3px)"
    const cell = 236
    for (let i = 0; i < 3; i++) c.fillText(s[i], 512 + (i - 1) * cell, 208)
    countTex.needsUpdate = true
  }

  // -- passes
  const camera = new THREE.PerspectiveCamera(FOV, W / H, 0.3, 400)
  const half = { type: THREE.HalfFloatType, depthBuffer: false }
  const rtAbove = new THREE.WebGLRenderTarget(1, 1, half)
  const rtBelow = new THREE.WebGLRenderTarget(1, 1, half)
  const rtComp = new THREE.WebGLRenderTarget(1, 1, half)
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.32, 0.28, 0.08)
  const tri = new THREE.BufferGeometry()
  tri.setAttribute("position", new THREE.BufferAttribute(Float32Array.of(-1, -1, 0, 3, -1, 0, -1, 3, 0), 3))
  tri.setAttribute("uv", new THREE.BufferAttribute(Float32Array.of(0, 0, 2, 0, 0, 2), 2))
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const floorMat = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: FLOOR_FRAG,
    uniforms: {
      uAbove: { value: rtAbove.texture },
      uBelow: { value: rtBelow.texture },
      uInvProj: { value: new THREE.Matrix4() },
      uCamWorld: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector3() },
      uTime: { value: 0 },
      uGlint: { value: 0 },
      uScale: { value: 1 },
      uSheen: { value: new THREE.Color("#ffd9a8") },
    },
    depthTest: false,
    depthWrite: false,
  })
  const finishMat = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: FINISH_FRAG,
    uniforms: {
      uComp: { value: rtComp.texture },
      uExposure: { value: 1.15 },
      uWash: { value: 0 },
      uWashCol: { value: new THREE.Color("#fff4e4") },
      uInk: { value: new THREE.Color(INK) },
      uAspect: { value: 1 },
      uTime: { value: 0 },
    },
    depthTest: false,
    depthWrite: false,
  })
  const floorQuad = new THREE.Mesh(tri, floorMat)
  const finishQuad = new THREE.Mesh(tri, finishMat)
  floorQuad.frustumCulled = finishQuad.frustumCulled = false

  // -- simulation state
  const pos = new Float32Array(MAX * 3)
  const vel = new Float32Array(MAX * 3)
  const age = new Float32Array(MAX)
  const life = new Float32Array(MAX)
  const phase = new Float32Array(MAX)
  const flick = new Float32Array(MAX)
  const rad = new Float32Array(MAX)
  const home = new Float32Array(MAX * 3) // a point of the word, for word sparks
  const delay = new Float32Array(MAX)
  const isWord = new Uint8Array(MAX)
  let wordCount = 0
  // slot 0 is the fountain's heart from ignition until the gather
  let core = false
  let coreAt = 0
  const coreCol = new THREE.Color("#fff6e6")
  let wordCentre = new THREE.Vector3()
  let wordRadius = 0.03
  let cursor = 0
  let carry = 0

  const grad = o.palette.map((c) => new THREE.Color(c))
  const tmpC = new THREE.Color()
  function paint(i: number) {
    const f = Math.random() * (grad.length - 1)
    const k = Math.min(grad.length - 2, Math.floor(f))
    if (grad.length === 1) tmpC.copy(grad[0])
    else tmpC.lerpColors(grad[k], grad[k + 1], f - k)
    tmpC.toArray(aCol.array as Float32Array, i * 3)
  }

  // scale-dependent layout, refreshed on resize
  let S = 1
  let dist = BASE_DIST
  const emitter = new THREE.Vector3(0, 2, 0)
  const last = new THREE.Vector3(0, 2, 0)
  const goal = new THREE.Vector3(0, 2, 0)
  const look = new THREE.Vector3(0, 1.2, 0)
  // two framings: low over the floor for the fountain, then craned up over the word,
  // so the horizon clears the letters and the lacquer shows the word's reflection
  const low = { eye: 2, at: 1.2 }
  const high = { eye: 3.4, at: 1.1 }
  let crane = 0
  let emitH = 2

  function spawn(i: number, at: THREE.Vector3, carried: THREE.Vector3, p: number) {
    const cone = 0.55 + 0.5 * p
    const tilt = Math.acos(1 - Math.random() * (1 - Math.cos(cone)))
    const turn = Math.random() * Math.PI * 2
    const speed = S * (2.2 + 2.6 * p) * (0.45 + 0.75 * Math.random())
    const i3 = i * 3
    pos[i3] = at.x
    pos[i3 + 1] = at.y
    pos[i3 + 2] = at.z
    vel[i3] = Math.sin(tilt) * Math.cos(turn) * speed + carried.x * 0.25
    vel[i3 + 1] = Math.cos(tilt) * speed + carried.y * 0.25
    vel[i3 + 2] = Math.sin(tilt) * Math.sin(turn) * speed * 0.8 + carried.z * 0.25
    age[i] = 0
    life[i] = 1.4 + Math.random() * (2 + 5 * p)
    phase[i] = Math.random()
    flick[i] = 0.5 + Math.random()
    rad[i] = S * 0.03 * (0.5 + Math.random() * Math.random() * 1.5)
    isWord[i] = 0
    paint(i)
  }
  function freeSlot() {
    for (let k = 0; k < MAX; k++) {
      const i = (cursor + k) % MAX
      if (life[i] === 0 && !isWord[i]) {
        cursor = i + 1
        return i
      }
    }
    return -1
  }
  const zero = new THREE.Vector3()
  function burstAt(at: THREE.Vector3, count: number, speed: number) {
    for (let k = 0; k < count; k++) {
      const i = freeSlot()
      if (i < 0) break
      spawn(i, at, zero, 1)
      const u = 2 * Math.random() - 1
      const turn = Math.random() * Math.PI * 2
      const f = Math.sqrt(1 - u * u)
      const s = speed * S * (0.2 + 0.8 * Math.cbrt(Math.random()))
      vel[i * 3] = f * Math.cos(turn) * s
      vel[i * 3 + 1] = u * s
      vel[i * 3 + 2] = f * Math.sin(turn) * s
    }
  }
  function clearAll() {
    core = false
    life.fill(0)
    isWord.fill(0)
    ;(aPos.array as Float32Array).fill(0)
    ;(aLook.array as Float32Array).fill(0)
    wordCount = 0
  }

  // -- the word, as points
  let wordPts: number[] = []
  let wordAspect = 4
  function sampleWord() {
    const text = o.word.trim() || "Hello"
    const c = document.createElement("canvas")
    const ctx = c.getContext("2d")
    if (!ctx) return
    const fs = 220
    ctx.font = "italic 600 " + fs + "px " + SERIF_STACK
    const m = ctx.measureText(text)
    const w = Math.ceil(m.width + fs * 0.3)
    const h = Math.ceil(fs * 1.25)
    c.width = w
    c.height = h
    ctx.font = "italic 600 " + fs + "px " + SERIF_STACK
    ctx.fillStyle = "#fff"
    ctx.textBaseline = "alphabetic"
    ctx.textAlign = "center"
    ctx.fillText(text, w / 2, fs * 0.95)
    const data = ctx.getImageData(0, 0, w, h).data
    let filled = 0
    let minY = h, maxY = 0, minX = w, maxX = 0
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (data[(y * w + x) * 4 + 3] > 140) {
          filled++
          if (y < minY) minY = y
          if (y > maxY) maxY = y
          if (x < minX) minX = x
          if (x > maxX) maxX = x
        }
    const raw = gpSample(data, w, h, gpStepFor(filled, WANT_WORD), 7)
    // crop to the ink so the word's own box is 0..1
    const bw = Math.max(1, maxX - minX), bh = Math.max(1, maxY - minY)
    wordPts = []
    for (let k = 0; k < raw.length; k += 2) wordPts.push((raw[k] * w - minX) / bw, (raw[k + 1] * h - minY) / bh)
    wordAspect = bw / bh
    // one bead's radius from the point pitch, so the strokes read as filled
    const pitch = gpStepFor(filled, WANT_WORD) / bw
    wordRadius = pitch * WORD_W * 0.34
  }
  function wordWorld(k: number, out: THREE.Vector3) {
    const ww = WORD_W
    const wh = ww / wordAspect
    const lift = 0.28 * S
    out.set((wordPts[k * 2] - 0.5) * ww, lift + (1 - wordPts[k * 2 + 1]) * wh, (Math.random() - 0.5) * 0.04)
    return out
  }

  // -- layout
  function layout(w: number, h: number) {
    W = w
    H = h
    const aspect = w / h
    camera.aspect = aspect
    dist = gpFitDistance(WORD_W, aspect, FOV, aspect < 1 ? 0.82 : 0.6)
    S = gpSceneScale(dist, BASE_DIST)
    emitH = 2.1 * S
    const wh = WORD_W / wordAspect
    low.at = Math.max(1.15 * S, 0.28 * S + wh * 0.55)
    low.eye = low.at + 0.55 * S
    high.eye = 0.28 * S + wh + 0.75 * S
    high.at = 0.28 * S + wh * 0.3
    look.set(0, low.at + (high.at - low.at) * crane, 0)
    camera.position.set(0, low.eye + (high.eye - low.eye) * crane, dist)
    camera.lookAt(look)
    camera.updateProjectionMatrix()
    const q = Math.min(dpr, Math.sqrt(2.6e6 / (w * h)))
    gl.setPixelRatio(q)
    gl.setSize(w, h, false)
    const bw = Math.max(1, Math.floor(w * q)), bh = Math.max(1, Math.floor(h * q))
    rtAbove.setSize(bw, bh)
    rtComp.setSize(bw, bh)
    rtBelow.setSize(Math.max(1, bw >> 1), Math.max(1, bh >> 1))
    const gw = Math.min(bw, 1280)
    bloom.setSize(gw, Math.round((gw * bh) / bw))
    shared.uPixel.value = (2 * Math.tan((FOV * Math.PI) / 360)) / bh
    floorMat.uniforms.uScale.value = S
    finishMat.uniforms.uAspect.value = aspect
    countMesh.scale.setScalar(2.4 * S)
    countMesh.position.set(0, -0.62 * S, 2.4 * S)
    if (ph === "load" || ph === "dark") {
      goal.set(0, emitH, 0)
    }
    if (wordCount) {
      const v = new THREE.Vector3()
      for (let i = 0; i < wordCount; i++) {
        wordWorld(i, v)
        home[i * 3] = v.x
        home[i * 3 + 1] = v.y
        home[i * 3 + 2] = v.z
      }
      wordCentre.set(0, 0.28 * S + WORD_W / wordAspect / 2, 0)
    }
  }

  // -- pointer
  const pointer = { x: 0, y: 0, active: false, last: -10, world: new THREE.Vector3(), has: false }
  const ray = new THREE.Raycaster()
  const zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
  const ndc = new THREE.Vector2()
  const hit = new THREE.Vector3()
  function onMove(e: PointerEvent) {
    const r = host.getBoundingClientRect()
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1
    pointer.y = 1 - ((e.clientY - r.top) / r.height) * 2
    pointer.active = true
    pointer.last = clock
  }
  function onLeave() {
    pointer.active = false
  }
  let downAt = { x: 0, y: 0 }
  function onDown(e: PointerEvent) {
    downAt = { x: e.clientX, y: e.clientY }
  }
  function onUp(e: PointerEvent) {
    if (e.button !== 0 || Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) return
    if (ph === "load") burstAt(emitter, small ? 300 : 700, 7)
    else if (ph === "hold") toBurst()
  }
  host.addEventListener("pointermove", onMove)
  host.addEventListener("pointerleave", onLeave)
  host.addEventListener("pointerdown", onDown)
  host.addEventListener("pointerup", onUp)

  // -- timeline
  let ph: Phase = "dark"
  let phT = 0
  let clock = 0
  let progress = 0
  let external: number | null = null
  let simT = 0
  let rush = false
  let duration = 4.6
  function setPhase(p: Phase) {
    ph = p
    phT = 0
    o.onPhase(p)
  }

  function toGather() {
    core = false
    sampleWord()
    const n = Math.min(MAX, wordPts.length / 2)
    wordCount = n
    const v = new THREE.Vector3()
    wordCentre.set(0, 0.28 * S + WORD_W / wordAspect / 2, 0)
    for (let i = 0; i < n; i++) {
      wordWorld(i, v)
      home[i * 3] = v.x
      home[i * 3 + 1] = v.y
      home[i * 3 + 2] = v.z
      // left to right, with a little scatter, so the word writes itself
      delay[i] = 0.55 * wordPts[i * 2] + 0.3 * Math.random()
      if (life[i] === 0) {
        // a dead slot rises out of the pool
        const i3 = i * 3
        // a dead slot lights somewhere in the air over the pool
        pos[i3] = (Math.random() - 0.5) * WORD_W * 1.1
        pos[i3 + 1] = (0.15 + Math.random() * 2.2) * S
        pos[i3 + 2] = (Math.random() - 0.5) * 4 * S
        vel[i3] = (Math.random() - 0.5) * 0.4 * S
        vel[i3 + 1] = (Math.random() - 0.5) * 0.4 * S
        vel[i3 + 2] = (Math.random() - 0.5) * 0.4 * S
        age[i] = 0
        phase[i] = Math.random()
        flick[i] = 0.5 + Math.random()
        rad[i] = S * 0.02
        paint(i)
      }
      life[i] = 999
      age[i] = Math.min(age[i], 0.5)
      isWord[i] = 1
    }
    // the rest burn out quickly
    for (let i = n; i < MAX; i++) if (life[i] > 0) life[i] = Math.min(life[i], age[i] + 0.4 + Math.random() * 0.8)
    setPhase("gather")
  }
  function toBurst() {
    for (let i = 0; i < wordCount; i++) {
      const i3 = i * 3
      const dx = pos[i3] - wordCentre.x
      const dy = pos[i3 + 1] - wordCentre.y
      const s = (0.6 + Math.random() * 1.4) * S
      vel[i3] = dx * s * 0.7 + (Math.random() - 0.5) * S
      vel[i3 + 1] = dy * s * 0.8 + (1.5 + Math.random() * 2.5) * S
      vel[i3 + 2] = (5 + Math.random() * 11) * S
      // a fresh life, so the burst starts at full brightness and fades from there
      age[i] = 0.06
      life[i] = 0.8 + Math.random() * 0.5
      isWord[i] = 0
    }
    wordCount = 0
    setPhase("burst")
  }

  // -- reduced motion: one composed frame
  function stillFrame() {
    crane = 1
    clearAll()
    sampleWord()
    const n = Math.min(MAX, wordPts.length / 2)
    wordCount = 0
    const v = new THREE.Vector3()
    const A = aPos.array as Float32Array
    const B = aLook.array as Float32Array
    for (let i = 0; i < n; i++) {
      wordWorld(i, v)
      A[i * 4] = v.x
      A[i * 4 + 1] = v.y
      A[i * 4 + 2] = v.z
      // the same beads the animated word settles into
      A[i * 4 + 3] = wordRadius * (0.75 + Math.random() * 0.25)
      B[i * 4] = 0.4 + Math.random() * 0.45
      B[i * 4 + 1] = Math.random()
      paint(i)
    }
    // a soft pool of light on the floor
    const pool = Math.min(MAX - n, small ? 350 : 700)
    for (let k = 0; k < pool; k++) {
      const i = n + k
      const r = Math.sqrt(Math.random())
      const a = Math.random() * Math.PI * 2
      // behind and around the word's feet, so its reflection stays clear in front
      A[i * 4] = Math.cos(a) * r * WORD_W * 0.6
      A[i * 4 + 2] = Math.sin(a) * r * 1.6 * S - 1.4 * S
      A[i * 4 + 1] = 0.03 * S
      A[i * 4 + 3] = S * 0.028 * (0.5 + Math.random())
      B[i * 4] = 0.12 + Math.random() * 0.3
      B[i * 4 + 1] = Math.random()
      paint(i)
    }
    aPos.needsUpdate = aLook.needsUpdate = aCol.needsUpdate = true
    shared.uFocus.value = camera.position.distanceTo(look)
    shared.uAperture.value = 0.02
    shared.uBright.value = 1.7
    shared.uShine.value = 1
    floorMat.uniforms.uGlint.value = 0.4
    countMat.uniforms.uAlpha.value = 0
    o.onPhase("hold")
    draw(0)
  }

  // -- per frame
  const carried = new THREE.Vector3()
  const lerpV = new THREE.Vector3()
  function stepSparks(dt: number) {
    const A = aPos.array as Float32Array
    const B = aLook.array as Float32Array
    const g = 9 * S
    const lift = 0.0
    const springK = 26
    const springC = 2 * Math.sqrt(springK)
    if (core) {
      pos[0] = emitter.x
      pos[1] = emitter.y
      pos[2] = emitter.z
      vel[0] = vel[1] = vel[2] = 0
      A[0] = emitter.x
      A[1] = emitter.y
      A[2] = emitter.z
      A[3] = rad[0]
      B[0] = gpSmooth((clock - coreAt) / 0.35) * (1.6 + 0.25 * Math.sin(clock * 7))
      B[1] = 0
    }
    for (let i = core ? 1 : 0; i < MAX; i++) {
      const i3 = i * 3, i4 = i * 4
      if (life[i] === 0) {
        A[i4 + 3] = 0
        B[i4] = 0
        continue
      }
      age[i] += dt
      if (isWord[i]) {
        // before its turn, it keeps falling; then a critically damped spring to its home
        const turn = ph === "gather" ? phT - delay[i] : 9
        let tx = home[i3], ty = home[i3 + 1], tz = home[i3 + 2]
        if (pointer.has && (ph === "hold" || ph === "focus")) {
          const dx = tx - pointer.world.x, dy = ty - pointer.world.y
          const d2 = dx * dx + dy * dy
          const R = 0.9 * S
          const push = Math.exp(-d2 / (R * R)) * 0.55 * S
          const dl = Math.sqrt(d2) || 1
          tx += (dx / dl) * push
          ty += (dy / dl) * push
          tz += push * 0.6
        }
        if (turn > 0) {
          vel[i3] += ((tx - pos[i3]) * springK - vel[i3] * springC) * dt
          vel[i3 + 1] += ((ty - pos[i3 + 1]) * springK - vel[i3 + 1] * springC) * dt
          vel[i3 + 2] += ((tz - pos[i3 + 2]) * springK - vel[i3 + 2] * springC) * dt
          rad[i] += (wordRadius * (0.75 + 0.5 * flick[i] * 0.5) - rad[i]) * Math.min(1, dt * 3)
        } else {
          // waiting its turn, it hangs in the air and slows
          const drag = Math.max(0, 1 - dt * 1.6)
          vel[i3] *= drag
          vel[i3 + 1] *= drag
          vel[i3 + 2] *= drag
        }
        pos[i3] += vel[i3] * dt
        pos[i3 + 1] += vel[i3 + 1] * dt
        pos[i3 + 2] += vel[i3 + 2] * dt
        if (pos[i3 + 1] < rad[i]) {
          pos[i3 + 1] = rad[i]
          vel[i3 + 1] = Math.abs(vel[i3 + 1]) * 0.5
        }
        A[i4] = pos[i3]
        A[i4 + 1] = pos[i3 + 1]
        A[i4 + 2] = pos[i3 + 2]
        A[i4 + 3] = rad[i]
        const fadeIn = Math.min(1, age[i] / 0.7)
        const spark = 0.5 + 0.5 * Math.sin(clock * 5 * flick[i] + phase[i] * 6.28)
        B[i4] = fadeIn * (0.4 + 0.45 * spark * spark)
        B[i4 + 1] = phase[i]
        continue
      }
      const u = age[i] / life[i]
      if (u >= 1) {
        life[i] = 0
        A[i4 + 3] = 0
        B[i4] = 0
        continue
      }
      let vx = vel[i3], vy = vel[i3 + 1] - g * dt, vz = vel[i3 + 2]
      const r = rad[i] * (1 - u * 0.85)
      let y = pos[i3 + 1] + vy * dt
      if (y < r + lift) {
        y = r + lift
        vy = -vy * 0.58
        if (vy < 0.4 * S) vy = 0
        vx *= 0.94
        vz *= 0.94
      }
      vel[i3] = vx
      vel[i3 + 1] = vy
      vel[i3 + 2] = vz
      pos[i3] += vx * dt
      pos[i3 + 1] = y
      pos[i3 + 2] += vz * dt
      A[i4] = pos[i3]
      A[i4 + 1] = y
      A[i4 + 2] = pos[i3 + 2]
      A[i4 + 3] = r
      const fade = Math.min(1, age[i] / 0.06) * Math.pow(1 - u, 1.5)
      const spark = 0.5 + 0.5 * Math.sin(clock * 9 * flick[i] + phase[i] * 6.28)
      B[i4] = fade * (0.3 + 1.4 * spark * spark * spark)
      B[i4 + 1] = phase[i]
    }
    aPos.needsUpdate = true
    aLook.needsUpdate = true
    aCol.needsUpdate = true
  }

  const camBase = new THREE.Vector3()
  let par = { x: 0, y: 0 }
  function draw(dt: number) {
    // a whisper of parallax from the pointer
    const px = pointer.active ? pointer.x : 0
    const py = pointer.active ? pointer.y : 0
    par.x += (px - par.x) * Math.min(1, dt * 2)
    par.y += (py - par.y) * Math.min(1, dt * 2)
    const k = gpEaseInOut(crane)
    look.y = low.at + (high.at - low.at) * k
    camBase.set(par.x * 0.3 * S, low.eye + (high.eye - low.eye) * k + par.y * 0.18 * S, dist)
    camera.position.copy(camBase)
    camera.lookAt(look)
    camera.updateMatrixWorld()
    shared.uTime.value = clock
    floorMat.uniforms.uTime.value = clock
    finishMat.uniforms.uTime.value = clock
    floorMat.uniforms.uInvProj.value.copy(camera.projectionMatrixInverse)
    floorMat.uniforms.uCamWorld.value.copy(camera.matrixWorld)
    floorMat.uniforms.uEye.value.copy(camera.position)

    gl.setRenderTarget(rtAbove)
    gl.render(scene, camera)
    gl.setRenderTarget(rtBelow)
    gl.render(mirror, camera)
    gl.setRenderTarget(rtComp)
    gl.render(floorQuad, flat)
    bloom.render(gl, rtComp, rtComp, dt, false)
    gl.setRenderTarget(null)
    gl.render(finishQuad, flat)
  }

  function tick(dt: number) {
    clock += dt
    phT += dt
    const focusOnWord = camera.position.distanceTo(wordCentre.lengthSq() ? wordCentre : look)
    const glint = floorMat.uniforms.uGlint
    let wash = 0

    // pointer → the emitter's goal (load) or the parting point (word)
    if (pointer.active) {
      ndc.set(pointer.x, pointer.y)
      ray.setFromCamera(ndc, camera)
      if (ray.ray.intersectPlane(zPlane, hit)) {
        pointer.world.copy(hit)
        pointer.has = true
      }
    } else pointer.has = false

    if (ph === "dark") {
      glint.value = gpEaseOut(phT / 0.8)
      shared.uShine.value = 0
      countMat.uniforms.uAlpha.value = 0
      shared.uFocus.value = focusOnWord + 3 * S
      shared.uAperture.value = 0.03
      shared.uDrift.value = 0
      shared.uBright.value = 1.7
      emitter.set(0, emitH, 0)
      last.copy(emitter)
      goal.copy(emitter)
      if (phT > 0.4 && !core) {
        // the first spark: one white-hot bead that stays as the fountain's heart
        spawn(0, emitter, zero, 0)
        vel[0] = vel[1] = vel[2] = 0
        life[0] = 999
        rad[0] = 0.07 * S
        coreCol.toArray(aCol.array as Float32Array, 0)
        core = true
        coreAt = clock
      }
      if (phT > 0.8) {
        simT = 0
        progress = 0
        setPhase("load")
      }
    } else if (ph === "load") {
      glint.value = 1
      shared.uShine.value = gpSmooth((phT + 0.1) / 0.5)
      // the load
      if (external !== null) progress += (external - progress) * Math.min(1, dt * 6)
      else {
        simT += dt * (rush ? 4 : 1)
        progress = gpSimulated(simT, duration)
      }
      if (rush) progress = Math.max(progress, Math.min(100, progress + dt * 90))
      o.onCount(progress)
      paintCount(progress)
      countMat.uniforms.uAlpha.value = gpSmooth(phT / 0.6) * 0.85
      const p = progress / 100
      // the emitter: the pointer, or a slow wander
      const vis = Math.tan((FOV * Math.PI) / 360) * dist * camera.aspect
      if (pointer.has && clock - pointer.last < 2.5) {
        goal.set(gpClamp(pointer.world.x, -vis * 0.75, vis * 0.75), gpClamp(pointer.world.y, 0.9 * S, emitH * 1.6), 0)
      } else {
        goal.set(Math.sin(clock * 0.45) * Math.min(1.1 * S, vis * 0.3), emitH + Math.sin(clock * 0.8) * 0.25 * S, Math.cos(clock * 0.35) * 0.4 * S)
      }
      emitter.lerp(goal, 1 - Math.exp(-6 * dt))
      carried.subVectors(emitter, last).divideScalar(dt || 1)
      const rate = (small ? 0.45 : 1) * (110 + 560 * p)
      carry += rate * dt
      const n = Math.floor(carry)
      carry -= n
      for (let k = 0; k < n; k++) {
        const i = freeSlot()
        if (i < 0) break
        spawn(i, lerpV.lerpVectors(last, emitter, (k + 1) / n), carried, p)
      }
      last.copy(emitter)
      shared.uFocus.value = camera.position.distanceTo(emitter) + 1.2 * S
      shared.uAperture.value = 0.028
      shared.uDrift.value = 0.0
      const done = external !== null ? external >= 100 && progress > 99.5 : progress >= 100
      if (done && phT > 1.2) toGather()
    } else if (ph === "gather") {
      glint.value = 1 - 0.6 * gpSmooth(phT / 1.2)
      // still out of focus while the sparks find their places
      countMat.uniforms.uAlpha.value = 0.85 * (1 - gpSmooth(phT / 0.5))
      shared.uFocus.value += (focusOnWord + 6 * S - shared.uFocus.value) * Math.min(1, dt * 2.5)
      shared.uAperture.value += (0.05 - shared.uAperture.value) * Math.min(1, dt * 2.5)
      // overlapping discs add up, so the out-of-focus word is held lower until it sharpens
      shared.uBright.value += (1.0 - shared.uBright.value) * Math.min(1, dt * 3)
      if (phT > 1.75) setPhase("focus")
    } else if (ph === "focus") {
      const k = gpEaseInOut(phT / 0.95)
      shared.uFocus.value = focusOnWord + 6 * S * (1 - k)
      shared.uAperture.value = 0.05 - 0.03 * k
      shared.uBright.value = 1.0 + 0.7 * k
      glint.value = 0.4
      if (phT > 0.95) setPhase("hold")
    } else if (ph === "hold") {
      shared.uFocus.value = focusOnWord
      shared.uAperture.value = 0.02
      glint.value = 0.4
      shared.uDrift.value += (0.012 * S - shared.uDrift.value) * Math.min(1, dt)
      if (phT > (o.loop ? 2.2 : 1.8)) toBurst()
    } else if (ph === "burst") {
      // the lens opens and the light washes out
      // the lens opens: every spark swells into a disc and the discs carry more light,
      // so the frame fills with warm bokeh instead of thinning out
      const k = gpEaseInOut(phT / 1.3)
      shared.uAperture.value = 0.02 + 0.09 * k
      shared.uFocus.value = focusOnWord
      shared.uBright.value = 1.7 * (1 + 13 * k)
      glint.value = 0.4 * (1 - k)
      wash = o.loop ? 0 : 0.92 * gpSmooth((phT - 0.45) / 0.85)
      if (phT > 1.3) setPhase("rest")
    } else if (ph === "rest") {
      const peak = 0.92
      if (o.loop) {
        // the last discs dim into the dark, then it starts over
        glint.value = 0
        shared.uBright.value = 1.7 * 14 * (1 - gpSmooth(phT / 0.7)) + 1.7 * gpSmooth(phT / 0.7)
        if (phT > 1.1) {
          clearAll()
          rush = false
          setPhase("dark")
        }
      } else {
        wash = peak
        if (phT > 0.2) {
          setPhase("done")
          o.onDone()
        }
      }
    } else if (ph === "done") {
      wash = o.loop ? 0 : 0.92
    }
    const craneTo = ph === "gather" || ph === "focus" || ph === "hold" || ph === "burst" ? 1 : 0
    crane = craneTo > crane ? Math.min(1, crane + dt / 2.2) : Math.max(0, crane - dt / 1.1)
    finishMat.uniforms.uWash.value = wash
    finishMat.uniforms.uExposure.value = 1.15 + (ph === "burst" ? 0.9 * gpSmooth(phT / 1.0) : 0)
    stepSparks(dt)
    draw(dt)
  }

  let raf = 0
  let prev = 0
  let alive = true
  function frame(now: number) {
    if (!alive) return
    raf = requestAnimationFrame(frame)
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 1 / 60
    prev = now
    if (ph === "done") return
    tick(dt)
  }

  sampleWord()
  layout(W, H)
  if (o.still) stillFrame()
  else {
    setPhase("dark")
    raf = requestAnimationFrame(frame)
  }

  const ro = new ResizeObserver((es) => {
    const r = es[0].contentRect
    const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height))
    if (w === W && h === H) return
    layout(w, h)
    if (o.still) stillFrame()
  })
  ro.observe(host)

  return {
    setProgress(v: number | null) {
      external = v === null ? null : gpClamp(v, 0, 100)
    },
    setDuration(d: number) {
      duration = d
    },
    skip() {
      if (ph === "load") {
        rush = true
        if (external !== null) external = 100
      } else if (ph === "hold" || ph === "focus") toBurst()
      else if (ph === "dark") phT = Math.max(phT, 0.8)
    },
    dispose() {
      alive = false
      cancelAnimationFrame(raf)
      ro.disconnect()
      host.removeEventListener("pointermove", onMove)
      host.removeEventListener("pointerleave", onLeave)
      host.removeEventListener("pointerdown", onDown)
      host.removeEventListener("pointerup", onUp)
      geo.dispose()
      upMat.dispose()
      downMat.dispose()
      countMat.dispose()
      countTex.dispose()
      countMesh.geometry.dispose()
      floorMat.dispose()
      finishMat.dispose()
      tri.dispose()
      bloom.dispose()
      rtAbove.dispose()
      rtBelow.dispose()
      rtComp.dispose()
      gl.dispose()
      gl.forceContextLoss()
    },
  }
}

// ---------------------------------------------------------------- component

const GP_CSS = `
.gpp-root { position: relative; width: 100%; overflow: hidden; isolation: isolate; outline: none; }
.gpp-stage { position: absolute; inset: 0; transition: opacity 0.7s cubic-bezier(0.22, 1, 0.36, 1); }
.gpp-root[data-phase="done"] .gpp-stage { opacity: 0; pointer-events: none; }
.gpp-canvas { display: block; width: 100%; height: 100%; max-width: none; touch-action: pan-y; cursor: crosshair; }
.gpp-caption {
  position: absolute; left: 0; right: 0; bottom: clamp(28px, 9%, 72px);
  margin: 0 auto; width: max-content; max-width: calc(100% - 48px);
  text-align: center; font-family: var(--gpp-mono); font-size: 11px; line-height: 1.4;
  letter-spacing: 0.22em; text-transform: uppercase; color: var(--gpp-cap);
  opacity: 0; translate: 0 8px; pointer-events: none;
  transition: opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), translate 0.6s cubic-bezier(0.22, 1, 0.36, 1);
}
.gpp-root[data-phase="focus"] .gpp-caption,
.gpp-root[data-phase="hold"] .gpp-caption { opacity: 1; translate: 0 0; transition-delay: 0.35s; }
.gpp-root[data-phase="burst"] .gpp-caption { opacity: 0; transition-duration: 0.35s; }
.gpp-sr { position: absolute; width: 1px; height: 1px; margin: -1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.gpp-fallback {
  position: absolute; inset: 0; display: grid; place-items: center;
  font-family: var(--gpp-serif); font-style: italic; font-weight: 600;
  font-size: clamp(40px, 9vw, 120px); color: #fff1c9;
  text-shadow: 0 0 18px rgba(255, 184, 107, 0.7), 0 0 60px rgba(255, 111, 97, 0.35);
}
.gpp-page { position: absolute; inset: 0; }
@media (prefers-reduced-motion: reduce) {
  .gpp-caption { transition: none; }
}
`

export default function GlimmerPoolPreloader({
  height = "100svh",
  word = "Kedhar",
  caption = "Design engineer · Interfaces in motion",
  palette = DEFAULT_PALETTE,
  duration = 4.6,
  progress,
  loop = true,
  onComplete,
  children,
  className,
  style,
}: GlimmerPoolPreloaderProps) {
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const barRef = React.useRef(null as HTMLSpanElement | null)
  const engineRef = React.useRef(null as Engine | null)
  const onCompleteRef = React.useRef(onComplete)
  onCompleteRef.current = onComplete
  const [failed, setFailed] = React.useState(false)
  const [finished, setFinished] = React.useState(false)
  const pageRef = React.useRef(null as HTMLDivElement | null)
  const paletteKey = palette.join(",")

  React.useEffect(() => {
    const root = rootRef.current
    const stage = stageRef.current
    if (!root || !stage) return
    // a fresh canvas per mount: a context that was forced lost can never be used again
    const canvas = document.createElement("canvas")
    canvas.className = "gpp-canvas"
    canvas.setAttribute("aria-hidden", "true")
    stage.prepend(canvas)
    const still = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let engine: Engine | null = null
    try {
      engine = createEngine(canvas, root, {
        word,
        palette: paletteKey.split(","),
        loop,
        still,
        onPhase(p) {
          root.dataset.phase = p
        },
        onCount(v) {
          barRef.current?.setAttribute("aria-valuenow", String(Math.round(v)))
        },
        onDone() {
          barRef.current?.setAttribute("aria-valuenow", "100")
          setFinished(true)
          onCompleteRef.current?.()
        },
      })
    } catch {
      canvas.remove()
      setFailed(true)
      return
    }
    engineRef.current = engine
    if (still) {
      barRef.current?.setAttribute("aria-valuenow", "100")
      if (!loop) {
        const t = window.setTimeout(() => {
          root.dataset.phase = "done"
          setFinished(true)
          onCompleteRef.current?.()
        }, 600)
        return () => {
          window.clearTimeout(t)
          engine?.dispose()
          engineRef.current = null
          canvas.remove()
        }
      }
    }
    return () => {
      engine?.dispose()
      engineRef.current = null
      canvas.remove()
    }
  }, [word, paletteKey, loop])

  React.useEffect(() => {
    engineRef.current?.setProgress(typeof progress === "number" ? progress : null)
  }, [progress])
  React.useEffect(() => {
    engineRef.current?.setDuration(duration)
  }, [duration])

  // the page stays out of the tab order until the light has washed out (set by hand: React 18 and 19 disagree on the prop)
  React.useEffect(() => {
    pageRef.current?.toggleAttribute("inert", !finished)
  }, [finished])

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      engineRef.current?.skip()
    }
  }

  const rootStyle = {
    height,
    background: INK,
    color: "#fff1c9",
    "--gpp-serif": SERIF_STACK,
    "--gpp-mono": MONO_STACK,
    "--gpp-cap": "rgba(255, 236, 210, 0.72)",
    ...style,
  } as React.CSSProperties

  return (
    <div
      ref={rootRef}
      className={["gpp-root", className].filter(Boolean).join(" ")}
      style={rootStyle}
      data-phase="dark"
      tabIndex={0}
      onKeyDown={onKey}
      aria-label={"Loading " + (word.trim() || "page")}
    >
      <style>{GP_CSS}</style>
      {!loop && (
        <div ref={pageRef} className="gpp-page" aria-hidden={!finished}>
          {children}
        </div>
      )}
      <div ref={stageRef} className="gpp-stage">
          {failed && <div className="gpp-fallback" aria-hidden="true">{word}</div>}
          <p className="gpp-caption">{caption}</p>
          <span ref={barRef} className="gpp-sr" role="progressbar" aria-label="Loading" aria-valuemin={0} aria-valuemax={100} aria-valuenow={0} />
      </div>
    </div>
  )
}
