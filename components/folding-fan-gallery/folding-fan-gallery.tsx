"use client"

import * as React from "react"

/**
 * Folding Fan Gallery: one large picture at a time, printed across the pleats of
 * a paper fan. The next picture is already there as a closed fan on the right.
 * Pull it across and its pleats open one after another over the first. Push it
 * back and the first picture is still underneath.
 */

export type FanPicture = {
  /** Landscape, about 2:1. Keep the subject near the middle; the lower corners fall outside the fan. */
  src: string
  alt: string
  title: string
  /** Small line beside the title. */
  note?: string
  /** Turns the title into a link. */
  href?: string
  /** Colour of the table under this picture (hex). */
  color?: string
}

export type FoldingFanGalleryProps = {
  items?: FanPicture[]
  /** Which picture is open first. */
  defaultIndex?: number
  /** Runs with the index of the picture on top. */
  onChange?: (index: number) => void
  /** Name of the gallery for screen readers. */
  label?: string
  previousLabel?: string
  nextLabel?: string
  /** Number of pleats in each fan, 12 to 30. */
  pleats?: number
  /** Lifts the next fan a little the first time the gallery is seen. */
  hint?: boolean
  /** The two outer sticks, the inner sticks, and the text (hex). */
  accent?: string
  sticks?: string
  ink?: string
  /** Any CSS length. */
  height?: number | string
  className?: string
  style?: React.CSSProperties
}

const SITE = "https://kedhar-components.pages.dev/"
const FONT_HREF = "https://fonts.googleapis.com/css2?family=Familjen+Grotesk:wght@500..700&display=swap"

const PICTURES: FanPicture[] = [
  { src: SITE + "folding-fan-gallery/summit.webp", alt: "A snowy summit lit pink by the first sun", title: "First Light", note: "A summit at dawn", color: "#f7b32b" },
  { src: SITE + "folding-fan-gallery/meadow.webp", alt: "A hiker with a backpack on a steep green meadow", title: "Long Walk", note: "A meadow in the mist", color: "#f4a3bf" },
  { src: SITE + "folding-fan-gallery/bridge.webp", alt: "A stone arch bridge over a green river in an old town", title: "Old Bridge", note: "A river through town", color: "#8fd0e8" },
  { src: SITE + "folding-fan-gallery/cloud.webp", alt: "Tall clouds turned orange by a low sun", title: "Last Light", note: "Clouds at sunset", color: "#b9cf5a" },
]

/* -------------------------------------------------------------- the fan */

// #region fan
const STEP = 1 / 240
/** Steepness of a pleat when the fan is open, as an angle out of the table. */
const RISE = 0.027
/** Smallest angle between two folds. Folded this far, a fan hides behind its own stick. */
const THIN = 0.0002

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x))

type Fan = {
  /** Number of pleats, and the angle of each fold from the fixed stick. */
  n: number
  a: Float64Array
  v: Float64Array
  /** How far the fan opens, and the widest a pleat can be pulled. */
  span: number
  wide: number
}

function makeFan(n: number, span: number, open: boolean): Fan {
  const f: Fan = { n, a: new Float64Array(n + 1), v: new Float64Array(n + 1), span, wide: 2 * pleatSize(n, span) }
  layFan(f, open ? span : 0)
  return f
}

/** Flat width of half a pleat. The paper never stretches, so this never changes. */
function pleatSize(n: number, span: number) {
  return Math.acos(Math.cos(span / n / 2) * Math.cos(RISE))
}

/** How far a ridge stands off the table when its two folds are `gap` apart. */
function ridge(gap: number, half: number) {
  return Math.acos(clamp(Math.cos(half) / Math.cos(gap / 2), -1, 1))
}

/** Puts the free stick at `to` with every pleat equally open. */
function layFan(f: Fan, to: number) {
  const at = Math.max(to, f.n * THIN)
  for (let j = 0; j <= f.n; j++) {
    f.a[j] = (at * j) / f.n
    f.v[j] = 0
  }
}

/**
 * Moves the fan on by dt. The free stick is pulled towards `hand`; a fold only
 * follows once the paper on its leading side is tight, or when it is pushed.
 * Returns how much is still moving.
 */
function runFan(f: Fan, hand: number, hold: number, dt: number) {
  const { n, a, v, wide } = f
  let busy = 0
  for (let left = dt; left > 1e-6; left -= STEP) {
    const h = Math.min(left, STEP)
    busy = 0
    const was = a.slice()
    for (let j = 1; j <= n; j++) {
      let pull: number
      if (j === n) pull = hold * hold * (hand - a[n]) - 2 * 0.82 * hold * v[n]
      // Folded paper pushes its neighbours apart evenly; the sticks rub.
      else pull = 720 * (a[j + 1] + a[j - 1] - 2 * a[j]) - 15 * v[j]
      v[j] += pull * h
      a[j] += v[j] * h
    }
    a[n] = clamp(a[n], n * THIN, n * wide * 0.999)
    for (let j = n - 1; j > 0; j--) a[j] = clamp(a[j], a[j + 1] - wide, a[j + 1] - THIN)
    for (let j = 1; j < n; j++) a[j] = clamp(a[j], a[j - 1] + THIN, a[j - 1] + wide)
    for (let j = 1; j <= n; j++) {
      v[j] = (a[j] - was[j]) / h
      busy = Math.max(busy, Math.abs(v[j]))
    }
  }
  return busy
}
// #endregion

/* ------------------------------------------------------------- painting */

type Scene = {
  W: number
  H: number
  dpr: number
  /** Rivet, in CSS px from the top left, and the radius of the paper. */
  x: number
  y: number
  R: number
  /** World angle of the fixed stick. */
  from: number
}

type Look = { accent: number[]; sticks: number[] }
type Layer = { fan: Fan; pic: number }
type Painter = {
  picture: (i: number, img: HTMLImageElement) => void
  draw: (s: Scene, layers: Layer[], table: number[]) => void
  stop: () => void
}

/** Inner edge of the paper, as a share of its radius. */
const HOLE = 0.34
/** Keeps an inner stick behind the outer ones when the fan is folded. */
const tuck = (f: Fan, j: number) => {
  const e = Math.min(0.018, f.a[f.n] / 2)
  return clamp(f.a[j], e, f.a[f.n] - e)
}

const rgb = (hex: string) => {
  const h = hex.replace("#", "")
  const f = h.length === 3 ? h.replace(/./g, "$&$&") : h
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255 || 0)
}

/** Light from the upper right, so a fan that opens leftwards throws its shadow ahead. */
const LIGHT = [0.43, 0.6, 0.675]

const VERT = [
  "#version 300 es",
  "in vec4 a; in vec4 b; uniform vec4 uView; uniform vec2 uPivot; out vec2 vUv; out vec4 vB; out vec2 vP;",
  "void main(){ vec2 p = uPivot + vec2(a.x, -a.y); vP = p; vUv = a.zw; vB = b;",
  " gl_Position = vec4(p.x * uView.x - 1., 1. - p.y * uView.y, 0., 1.); }",
].join("\n")

const FRAG = [
  "#version 300 es",
  "precision highp float; in vec2 vUv; in vec4 vB; in vec2 vP; out vec4 o;",
  "uniform int uKind; uniform sampler2D uPic, uNear, uFar; uniform vec4 uView; uniform vec2 uFit; uniform vec3 uTone; uniform float uR, uHole; uniform vec3 uCast;",
  "uniform vec4 uBar;",
  "float h2(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }",
  "float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i), h2(i+vec2(1,0)), f.x), mix(h2(i+vec2(0,1)), h2(i+vec2(1,1)), f.x), f.y); }",
  // Shadow of the fans at this point: a tight one close to the paper and a wide soft one.
  "float sh(sampler2D t, vec2 d, vec3 w){ vec2 q = (vP - d) * uView.xy * .5; vec3 s = texture(t, vec2(q.x, 1. - q.y)).rgb * w; return max(s.r, max(s.g, s.b)); }",
  "void main(){",
  " float k = uR / 680.;",
  " if (uKind == 5) { o = vec4(1); return; }",
  " if (uKind == 0) {",
  "  vec2 q = vP * uView.xy * .5; float near = sh(uNear, vec2(-7., 11.) * k, vec3(1)), far = sh(uFar, vec2(-26., 42.) * k, vec3(1));",
  "  vec3 c = uTone * (1.045 - .13 * length((q - vec2(.72, .2)) * vec2(1., .8)));",
  "  c *= mix(vec3(1), uTone * .5 + .12, near * .5); c *= mix(vec3(1), uTone * .55 + .2, far * .5);",
  "  o = vec4(c + (h2(vP * 1.7) - .5) * .018, 1); return; }",
  " if (uKind == 1) {",
  "  float across = vB.x, r = vB.y, lit = vB.z;",
  "  vec2 uv = vUv; vec3 c = texture(uPic, uv).rgb;",
  "  float rim = min(uR - r, r - uHole * uR); float edge = fwidth(rim) + .001;",
  "  vec3 paper = vec3(.975, .955, .915);",
  "  c = mix(paper, c, smoothstep(5.5 * k - edge, 5.5 * k + edge, rim));",
  "  c *= .985 + .03 * n2(vP * vec2(.9, .7)) ;",
  "  c *= clamp(lit, .2, 1.34); c += max(lit - 1.05, 0.) * .1;",
  // The valley is darker, the ridge catches a hair of light.
  "  c *= mix(.8, 1., smoothstep(0., .5, across)); float w = fwidth(across);",
  "  c += .12 * smoothstep(1. - 1.6 * w - .012, 1., across) * step(w, .6);",
  "  c *= (1. - .5 * sh(uNear, vec2(-9., 9.) * k, uCast)) * (1. - .42 * sh(uFar, vec2(-20., 20.) * k, uCast));",
  "  o = vec4(c, 1); return; }",
  // Sticks: uBar = length, half width at the rivet, half width at the tip, tail.
  " if (uKind == 2 || uKind == 3) {",
  "  float t = vB.x, x = vB.y; float L = uBar.x, tail = uBar.w; float half_ = mix(uBar.y, uBar.z, clamp(t / L, 0., 1.));",
  "  half_ = t < 0. ? uBar.y * (1. + .12 * smoothstep(0., tail, -t)) : half_;",
  "  float e0 = half_; vec2 tip = vec2(max(t - (L - e0), 0.), x); vec2 end = vec2(max(-t - (tail - e0), 0.), x);",
  "  float d = (t > L * .5 ? length(tip) : t < 0. ? length(end) : abs(x)) - e0; float aa = fwidth(d); float m = smoothstep(aa * .6, -aa * .6, d);",
  "  float lx = vB.z; float u = x / half_; vec3 c = uTone;",
  "  float grain = n2(vec2(t * .035, x * 1.1 + vB.w * 31.)); c *= uKind == 2 ? .9 + .2 * grain : .97 + .06 * grain;",
  "  float be = smoothstep(.52, .8, abs(u)) * sign(u); c *= 1. + .1 * lx * u + .42 * be * lx; c += (uKind == 3 ? .1 : .05) * exp(-pow((u - .62 * sign(lx)) * 9., 2.)) * abs(lx);",
  "  c *= 1. - .35 * smoothstep(-2.2, 0., d);",
  "  if (uKind == 2) c *= 1. - .5 * smoothstep(uHole * uR - 34. * k, uHole * uR, t);",
  "  c *= (1. - .42 * sh(uNear, vec2(-7., 9.) * k, uCast)) * (1. - .3 * sh(uFar, vec2(-16., 20.) * k, uCast));",
  "  o = vec4(c, 1) * m; return; }",
  // Rivet.
  " float d = length(vB.xy) - uBar.x; float aa = fwidth(d); vec2 q = vB.xy / uBar.x; float z = sqrt(max(0., 1. - dot(q, q)));",
  " float l = dot(vec3(q, z), vec3(.43, .6, .675)); vec3 c = mix(vec3(.38, .27, .12), vec3(.98, .84, .5), smoothstep(-.1, .95, l)); c += pow(max(l, 0.), 22.) * .6;",
  " o = vec4(c, 1) * smoothstep(aa, -aa, d);",
  "}",
].join("\n")

const QUAD = "#version 300 es\nin vec2 a; out vec2 p; void main(){ p = a * .5 + .5; gl_Position = vec4(a, 0, 1); }"
const BLUR = [
  "#version 300 es",
  "precision highp float; in vec2 p; out vec4 o; uniform sampler2D t; uniform vec2 d;",
  "void main(){ vec4 s = texture(t, p) * .1964; s += (texture(t, p + d * 1.411) + texture(t, p - d * 1.411)) * .2969;",
  " s += (texture(t, p + d * 3.294) + texture(t, p - d * 3.294)) * .0945; s += (texture(t, p + d * 5.176) + texture(t, p - d * 5.176)) * .0104; o = s; }",
].join("\n")

/** Corners of every facet and stick for one fan, in px around the rivet. */
function shape({ fan: f }: Layer, s: Scene, aspect: number, out: number[]) {
  const start = s.from
  const half = pleatSize(f.n, f.span)
  const gap0 = f.span / f.n
  const flat = Math.cos(ridge(gap0, half))
  const R = s.R
  const r0 = R * HOLE
  const reach = Math.sin(f.span / 2) * R
  const low = Math.cos(f.span / 2) * r0
  // Where a point of the paper sits in the picture once the fan is open.
  const has = (2 * reach) / (R - low)
  const cu = Math.min(1, has / aspect)
  const cv = Math.min(1, aspect / has)
  const uv = (ang: number, r: number, k: number) => [0.5 + (cu * Math.cos(ang) * r * k) / (2 * reach), 0.5 + cv * (0.5 - (Math.sin(ang) * r * k - low) / (R - low))]
  for (let j = 0; j < f.n; j++) {
    const a0 = start + f.a[j]
    const a1 = start + f.a[j + 1]
    const up = ridge(f.a[j + 1] - f.a[j], half)
    const mid = (a0 + a1) / 2
    const k = Math.cos(up)
    const z = Math.sin(up)
    const m = [Math.cos(mid) * k, Math.sin(mid) * k, z]
    const b0 = s.from + gap0 * j
    const bm = b0 + gap0 / 2
    for (const side of [0, 1]) {
      const a = side ? a1 : a0
      const b = side ? b0 + gap0 : b0
      const e = [Math.cos(a), Math.sin(a), 0]
      // Face normal, turned towards the viewer.
      let nx = e[1] * m[2] - e[2] * m[1]
      let ny = e[2] * m[0] - e[0] * m[2]
      let nz = e[0] * m[1] - e[1] * m[0]
      const len = (Math.hypot(nx, ny, nz) || 1) * (nz < 0 ? -1 : 1)
      nx /= len
      ny /= len
      nz /= len
      const lit = 1 + 0.46 * ((nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LIGHT[2] - 1)
      const put = (across: number, r: number) => {
        const c = across ? m : e
        const [u, w] = across ? uv(bm, r, flat) : uv(b, r, 1)
        out.push(c[0] * r, c[1] * r, u, w, across, r, lit, j)
      }
      put(0, r0); put(0, R); put(1, r0)
      put(1, r0); put(0, R); put(1, R)
    }
  }
}

function bar(angle: number, L: number, w: number, tail: number, seed: number, out: number[]) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const side = -s * LIGHT[0] + c * LIGHT[1]
  const put = (t: number, x: number) => out.push(c * t - s * x, s * t + c * x, 0, 0, t, x, side / 0.74, seed)
  const a = -tail - 2
  const b = L + 2
  put(a, -w); put(b, -w); put(a, w)
  put(a, w); put(b, -w); put(b, w)
}

function glPainter(cv: HTMLCanvasElement, look: Look, count: number): Painter | null {
  const gl = cv.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance" })
  if (!gl) return null
  const make = (v: string, f: string) => {
    const p = gl.createProgram()!
    for (const [type, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) {
      const sh = gl.createShader(type)!
      gl.shaderSource(sh, text)
      gl.compileShader(sh)
      gl.attachShader(p, sh)
    }
    gl.bindAttribLocation(p, 0, "a")
    gl.bindAttribLocation(p, 1, "b")
    gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      for (const sh of gl.getAttachedShaders(p) || []) console.warn("FoldingFanGallery:", gl.getShaderInfoLog(sh))
      return null
    }
    const at: { [k: string]: WebGLUniformLocation | null } = {}
    return { p, u: (name: string) => (name in at ? at[name] : (at[name] = gl.getUniformLocation(p, name))) }
  }
  const main = make(VERT, FRAG)
  const blur = make(QUAD, BLUR)
  if (!main || !blur) return null

  const mesh = gl.createBuffer()
  const vao = gl.createVertexArray()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, mesh)
  gl.enableVertexAttribArray(0)
  gl.enableVertexAttribArray(1)
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0)
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16)
  const full = gl.createBuffer()
  const fullVao = gl.createVertexArray()
  gl.bindVertexArray(fullVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, full)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)

  const sheet = () => {
    const t = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, t)
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const blank = sheet()
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([238, 230, 214, 255]))
  const pics: (WebGLTexture | null)[] = Array(count).fill(null)
  const sizes: number[] = []
  const soft = gl.getExtension("EXT_texture_filter_anisotropic")
  const masks = [0, 1, 2, 3].map(() => ({ t: sheet(), f: gl.createFramebuffer() }))
  let mw = 0
  let mh = 0
  const resize = (s: Scene) => {
    const w = Math.round(s.W * s.dpr)
    const h = Math.round(s.H * s.dpr)
    if (cv.width !== w || cv.height !== h) {
      cv.width = w
      cv.height = h
    }
    const a = Math.max(8, Math.round(s.W / 4))
    const b = Math.max(8, Math.round(s.H / 4))
    if (a === mw && b === mh) return
    mw = a
    mh = b
    for (const m of masks) {
      gl.bindTexture(gl.TEXTURE_2D, m.t)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, mw, mh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, m.f)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, m.t, 0)
    }
  }
  const pass = (from: WebGLTexture, to: WebGLFramebuffer | null, dx: number, dy: number) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to)
    gl.bindTexture(gl.TEXTURE_2D, from)
    gl.uniform2f(blur.u("d"), dx / mw, dy / mh)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  return {
    picture(i, img) {
      sizes[i] = img.naturalWidth / img.naturalHeight
      pics[i] = sheet()
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      if (soft) gl.texParameterf(gl.TEXTURE_2D, soft.TEXTURE_MAX_ANISOTROPY_EXT, 4)
    },
    draw(s, layers, table) {
      resize(s)
      const { R } = s
      const tail = R * 0.022
      const long = R * 0.036
      const inner = { L: R * HOLE + 8, a: R * 0.0075, b: R * 0.0165 }
      const outer = { L: R * 1.006, a: R * 0.0105, b: R * 0.0155 }
      const data: number[] = []
      // The table and the rivet share the buffer with the two fans.
      for (const [x, y] of [[0, 0], [s.W, 0], [0, s.H], [0, s.H], [s.W, 0], [s.W, s.H]]) data.push(x - s.x, s.y - y, 0, 0, 0, 0, 0, 0)
      const q = R * 0.0125
      for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) data.push(x * (q + 2), y * (q + 2), 0, 0, x * (q + 2), y * (q + 2), 0, 0)
      const parts = layers.map((layer) => {
        const { fan, pic } = layer
        const at = s.from
        const leaf = data.length / 8
        shape(layer, s, sizes[pic] || 2, data)
        const thin = data.length / 8
        for (let j = 1; j < fan.n; j++) bar(at + tuck(fan, j), inner.L, inner.b + 2, tail, j * 0.37, data)
        const guard = data.length / 8
        bar(at, outer.L, outer.b + 2, long, 3, data)
        bar(at + fan.a[fan.n], outer.L, outer.b + 2, long, 7, data)
        return { leaf, thin, guard, end: data.length / 8, pic }
      })
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER, mesh)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW)
      gl.useProgram(main.p)
      gl.uniform4f(main.u("uView"), 2 / s.W, 2 / s.H, 0, 0)
      gl.uniform2f(main.u("uPivot"), s.x, s.y)
      gl.uniform1f(main.u("uR"), R)
      gl.uniform1f(main.u("uHole"), HOLE)
      gl.uniform1i(main.u("uPic"), 0)
      gl.uniform1i(main.u("uNear"), 1)
      gl.uniform1i(main.u("uFar"), 2)
      const kind = (k: number) => gl.uniform1i(main.u("uKind"), k)

      // Silhouettes, then two blurs, give the soft shadows.
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, blank)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, blank)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, blank)
      gl.disable(gl.BLEND)
      gl.viewport(0, 0, mw, mh)
      gl.bindFramebuffer(gl.FRAMEBUFFER, masks[0].f)
      gl.clearColor(0, 0, 0, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)
      kind(5)
      parts.forEach((p, i) => {
        gl.colorMask(i === 0, i === 1, i === 2, false)
        gl.drawArrays(gl.TRIANGLES, p.leaf, p.end - p.leaf)
      })
      gl.colorMask(true, true, true, true)
      gl.useProgram(blur.p)
      gl.bindVertexArray(fullVao)
      const k = R / 680
      pass(masks[0].t, masks[1].f, k * 0.9, 0)
      pass(masks[1].t, masks[2].f, 0, k * 0.9)
      pass(masks[2].t, masks[1].f, k * 2.4, 0)
      pass(masks[1].t, masks[3].f, 0, k * 2.4)
      pass(masks[3].t, masks[1].f, k * 4.2, 0)
      pass(masks[1].t, masks[3].f, 0, k * 4.2)

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, cv.width, cv.height)
      gl.useProgram(main.p)
      gl.bindVertexArray(vao)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, masks[2].t)
      gl.activeTexture(gl.TEXTURE2)
      gl.bindTexture(gl.TEXTURE_2D, masks[3].t)
      gl.activeTexture(gl.TEXTURE0)
      kind(0)
      gl.uniform3fv(main.u("uTone"), table)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      parts.forEach((p, i) => {
        gl.uniform3f(main.u("uCast"), 0, i < 1 ? 1 : 0, i < 2 ? 1 : 0)
        kind(2)
        gl.uniform3fv(main.u("uTone"), look.sticks)
        gl.uniform4f(main.u("uBar"), inner.L, inner.a, inner.b, tail)
        gl.drawArrays(gl.TRIANGLES, p.thin, p.guard - p.thin)
        kind(1)
        gl.bindTexture(gl.TEXTURE_2D, pics[p.pic] || blank)
        gl.drawArrays(gl.TRIANGLES, p.leaf, p.thin - p.leaf)
        kind(3)
        gl.uniform3fv(main.u("uTone"), look.accent)
        gl.uniform4f(main.u("uBar"), outer.L, outer.a, outer.b, long)
        gl.drawArrays(gl.TRIANGLES, p.guard, p.end - p.guard)
      })
      kind(4)
      gl.uniform4f(main.u("uBar"), q, 0, 0, 0)
      gl.drawArrays(gl.TRIANGLES, 6, 6)
    },
    stop() {
      gl.getExtension("WEBGL_lose_context")?.loseContext()
    },
  }
}

/** The same fan without WebGL: every facet is drawn with its own transform. */
function flatPainter(cv: HTMLCanvasElement, look: Look, count: number): Painter {
  const c = cv.getContext("2d")!
  const pics: (HTMLImageElement | null)[] = Array(count).fill(null)
  const css = (v: number[], k = 1, o = 1) => "rgba(" + v.map((x) => Math.round(clamp(x * k, 0, 1) * 255)).join(",") + "," + o + ")"
  const stick = (s: Scene, ang: number, L: number, a: number, b: number, tail: number, tone: number[]) => {
    c.save()
    c.translate(s.x, s.y)
    c.rotate(-ang)
    c.beginPath()
    c.moveTo(-tail, -a * 1.12)
    c.lineTo(0, -a)
    c.lineTo(L - b, -b)
    c.arc(L - b, 0, b, -Math.PI / 2, Math.PI / 2)
    c.lineTo(0, a)
    c.lineTo(-tail, a * 1.12)
    c.arc(-tail, 0, a * 1.12, Math.PI / 2, -Math.PI / 2)
    const g = c.createLinearGradient(0, -b, 0, b)
    const lit = -Math.sin(ang) * LIGHT[0] + Math.cos(ang) * LIGHT[1]
    g.addColorStop(0, css(tone, 1 + 0.35 * lit))
    g.addColorStop(1, css(tone, 1 - 0.35 * lit))
    c.fillStyle = g
    c.fill()
    c.restore()
  }
  const fan = (s: Scene, layer: Layer) => {
    const { fan: f, pic } = layer
    const at0 = s.from
    const { R } = s
    const img = pics[pic]
    const v: number[] = []
    for (let j = 1; j < f.n; j++) stick(s, at0 + tuck(f, j), R * HOLE + 8, R * 0.0075, R * 0.0165, R * 0.022, look.sticks)
    shape(layer, s, img ? img.naturalWidth / img.naturalHeight : 2, v)
    // Outline first, for the shadow under the paper.
    c.save()
    c.shadowColor = "rgba(40,20,10,.5)"
    c.shadowBlur = R * 0.05 * s.dpr
    c.shadowOffsetX = -R * 0.014 * s.dpr
    c.shadowOffsetY = R * 0.026 * s.dpr
    c.fillStyle = "#f8f3e9"
    c.beginPath()
    for (let i = 0; i < v.length; i += 96) {
      const r = R * HOLE
      const [ex, ey] = [v[i] / r, v[i + 1] / r]
      const [mx, my] = [v[i + 16] / r, v[i + 17] / r]
      const [fx, fy] = [v[i + 48] / r, v[i + 49] / r]
      const at = (x: number, y: number, k: number, go: "moveTo" | "lineTo") => c[go](s.x + x * k, s.y - y * k)
      at(ex, ey, r, "moveTo"); at(ex, ey, R, "lineTo"); at(mx, my, R, "lineTo"); at(fx, fy, R, "lineTo")
      at(fx, fy, r, "lineTo"); at(mx, my, r, "lineTo"); c.closePath()
    }
    c.fill()
    c.restore()
    const pad = R * 0.008
    for (let i = 0; i < v.length; i += 48) {
      // Valley and ridge at the inner and outer edge, here and in the picture.
      const P = (o: number) => [s.x + v[i + o], s.y - v[i + o + 1]]
      const [e0, e1, m0, m1] = [P(0), P(8), P(16), P(40)]
      const lit = v[i + 6]
      c.save()
      c.beginPath()
      const inx = (a: number[], b: number[], t: number) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const t = pad / (R - R * HOLE)
      for (const p of [inx(e0, e1, t), inx(e0, e1, 1 - t), inx(m0, m1, 1 - t), inx(m0, m1, t)]) c.lineTo(p[0], p[1])
      c.closePath()
      c.clip()
      if (img) {
        const w = img.naturalWidth
        const h = img.naturalHeight
        const Q = (o: number) => [v[i + o + 2] * w, v[i + o + 3] * h]
        const [a, b, d] = [Q(0), Q(8), Q(16)]
        const det = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1])
        const A = ((e1[0] - e0[0]) * (d[1] - a[1]) - (m0[0] - e0[0]) * (b[1] - a[1])) / det
        const C = ((m0[0] - e0[0]) * (b[0] - a[0]) - (e1[0] - e0[0]) * (d[0] - a[0])) / det
        const B = ((e1[1] - e0[1]) * (d[1] - a[1]) - (m0[1] - e0[1]) * (b[1] - a[1])) / det
        const D = ((m0[1] - e0[1]) * (b[0] - a[0]) - (e1[1] - e0[1]) * (d[0] - a[0])) / det
        c.transform(A, B, C, D, e0[0] - A * a[0] - C * a[1], e0[1] - B * a[0] - D * a[1])
        c.drawImage(img, 0, 0)
      }
      c.restore()
      c.beginPath()
      for (const p of [e0, e1, m1, m0]) c.lineTo(p[0], p[1])
      c.closePath()
      c.fillStyle = lit < 1 ? "rgba(20,12,24," + clamp((1 - lit) * 0.95, 0, 0.75).toFixed(3) + ")" : "rgba(255,250,235," + clamp((lit - 1) * 0.6, 0, 0.3).toFixed(3) + ")"
      c.fill()
    }
    for (const a of [0, f.a[f.n]]) stick(s, at0 + a, R * 1.006, R * 0.0105, R * 0.0155, R * 0.036, look.accent)
  }
  return {
    picture(i, img) {
      pics[i] = img
    },
    draw(s, layers, table) {
      const w = Math.round(s.W * s.dpr)
      const h = Math.round(s.H * s.dpr)
      if (cv.width !== w || cv.height !== h) {
        cv.width = w
        cv.height = h
      }
      c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0)
      c.fillStyle = css(table)
      c.fillRect(0, 0, s.W, s.H)
      for (const l of layers) fan(s, l)
      const g = c.createRadialGradient(s.x + s.R * 0.004, s.y - s.R * 0.005, 0, s.x, s.y, s.R * 0.0125)
      g.addColorStop(0, "#fff0c4")
      g.addColorStop(1, "#8a6428")
      c.fillStyle = g
      c.beginPath()
      c.arc(s.x, s.y, s.R * 0.0125, 0, Math.PI * 2)
      c.fill()
    },
    stop() {},
  }
}

/* ---------------------------------------------------------- the gallery */

// #region layout
type Place = { x: number; y: number; R: number; span: number; from: number; tall: boolean; edge: number }

/** Where the rivet goes and how wide the fan opens, from the frame alone. */
function place(W: number, H: number): Place {
  const tall = W < 560 && H > W * 1.15
  const edge = clamp(W * 0.032, 16, 52)
  const top = clamp(H * 0.045, 14, 48)
  const low = tall ? 196 : clamp(H * 0.05, 20, 50)
  const R = Math.min(H - top - low, tall ? W * 1.34 : W)
  const span = clamp(2 * Math.asin(clamp((W / 2 - edge - R * 0.0155) / (R * 0.99), 0, 0.9128)), 0.6, 2.3)
  const y = tall ? (H - (R + low)) / 2 + R : H - low
  return { x: W / 2, y, R, span, from: (Math.PI - span) / 2, tall, edge }
}
// #endregion

/** Largest title that stays clear of the left stick. `wide` is the widest line, in ems. */
function titleSize(W: number, H: number, low: number, note: number, wide: number, lines: number, p: Place) {
  let fs = p.tall ? clamp(W * 0.15, 40, 76) : clamp(Math.min(W * 0.061, H * 0.11), 30, 104)
  const room = (size: number) => {
    const right = p.edge + wide * size
    if (p.tall) return W - p.edge - right
    const top = H - low - note * 1.8 - size * (0.22 + 0.86 * lines)
    return (p.x - right) * Math.sin(p.from) - (p.y - top) * Math.cos(p.from) - p.R * 0.0155 - 16
  }
  while (fs > 20 && room(fs) < 0) fs -= 0.5
  return fs
}

/** How far the next fan stands open while it waits. */
const AJAR = 0.1

const CSS = [
  ".ffg-root,.ffg-root *{box-sizing:border-box}",
  ".ffg-root{position:relative;width:100%;min-height:340px;overflow:hidden;isolation:isolate;font-family:'Familjen Grotesk','Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased;container-type:size}",
  ".ffg-root canvas{position:absolute;inset:0;width:100%;height:100%;max-width:none;display:block;z-index:0;opacity:0;transition:opacity .45s ease}",
  ".ffg-root[data-fan] canvas{opacity:1}",
  ".ffg-root:not([data-type]) .ffg-name,.ffg-root:not([data-type]) .ffg-nav{opacity:0}",
  ".ffg-hold{position:absolute;inset:0;z-index:1;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}",
  ".ffg-root[data-held] .ffg-hold{cursor:grabbing}",
  ".ffg-pic{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}",
  ".ffg-name{position:absolute;z-index:2;margin:0;left:var(--ffg-edge);bottom:var(--ffg-low);font-weight:700;line-height:.86;pointer-events:none;transition:opacity .2s ease,transform .32s cubic-bezier(.3,.1,.2,1)}",
  ".ffg-name[data-out]{opacity:0;transform:translateY(10px);transition-duration:.16s}",
  ".ffg-name a{color:inherit;text-decoration:none;pointer-events:auto}",
  ".ffg-name a:hover{text-decoration:underline;text-decoration-thickness:.06em;text-underline-offset:.12em}",
  ".ffg-title{letter-spacing:-.01em;display:block;margin-left:-.04em;font-size:var(--ffg-size,56px);white-space:pre-line}",
  ".ffg-note{display:block;margin-top:.7em;font-size:var(--ffg-note,18px);font-weight:500;letter-spacing:-.01em;line-height:1.1}",
  ".ffg-nav{position:absolute;transition:opacity .3s ease;z-index:2;right:var(--ffg-edge);bottom:calc(var(--ffg-low) - 12px);display:flex;gap:clamp(14px,1.8cqw,28px)}",
  ".ffg-nav button{appearance:none;margin:0;padding:12px 0;border:0;background:none;color:inherit;font:inherit;font-size:clamp(16px,1.7cqw,28px);font-weight:700;letter-spacing:-.02em;line-height:1.1;cursor:pointer;touch-action:manipulation;text-decoration:underline;text-decoration-color:transparent;text-decoration-thickness:2px;text-underline-offset:5px;transition:text-decoration-color .2s}",
  ".ffg-nav button:hover{text-decoration-color:currentColor}",
  ".ffg-nav button:focus-visible,.ffg-name a:focus-visible{outline:2px solid currentColor;outline-offset:4px;border-radius:2px}",
  ".ffg-root[data-tall] .ffg-nav button{font-size:18px}",
  "@media (prefers-reduced-motion:reduce){.ffg-root canvas,.ffg-name,.ffg-nav,.ffg-nav button{transition:none}}",
].join("\n")

const load = (src: string) =>
  new Promise<HTMLImageElement | null>((done) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.onload = () => done(img)
    img.onerror = () => done(null)
    img.src = src
  })

type Control = { go: (by: number) => void }

export default function FoldingFanGallery({
  items = PICTURES,
  defaultIndex = 0,
  onChange,
  label = "Gallery",
  previousLabel = "Previous",
  nextLabel = "Next",
  pleats = 24,
  hint = true,
  accent = "#d5281b",
  sticks = "#7a1a14",
  ink = "#1b1210",
  height = "100svh",
  className,
  style,
}: FoldingFanGalleryProps) {
  const count = items.length
  const first = count ? ((defaultIndex % count) + count) % count : 0
  const root = React.useRef(null as HTMLElement | null)
  const hold = React.useRef(null as HTMLDivElement | null)
  const ctl = React.useRef(null as Control | null)
  const tell = React.useRef(onChange)
  tell.current = onChange
  const at = React.useRef(first)
  const [shown, setShown] = React.useState(first)
  const [out, setOut] = React.useState(false)
  const key = items.map((i) => i.src + "|" + (i.color || "")).join("\n")

  React.useEffect(() => {
    if (document.querySelector('link[href="' + FONT_HREF + '"]')) return
    const l = document.createElement("link")
    l.rel = "stylesheet"
    l.href = FONT_HREF
    document.head.append(l)
  }, [])

  React.useEffect(() => {
    const el = root.current
    const pad = hold.current
    if (!el || !pad || !count) return
    const off = new AbortController()
    const on = { signal: off.signal }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)")
    const look: Look = { accent: rgb(accent), sticks: rgb(sticks) }
    const tables = items.map((i) => rgb(i.color || "#f7b32b"))
    const wrap = (i: number) => ((i % count) + count) % count
    const many = count > 1

    const photos: (HTMLImageElement | null)[] = items.map(() => null)
    let cv = document.createElement("canvas")
    const mount = () => {
      cv.setAttribute("aria-hidden", "true")
      el.prepend(cv)
    }
    const redraw = () => {
      cv.remove()
      cv = document.createElement("canvas")
      const p = flatPainter(cv, look, count)
      photos.forEach((img, i) => img && p.picture(i, img))
      mount()
      return p
    }
    const gl = glPainter(cv, look, count)
    let paint: Painter = gl || redraw()
    if (gl) mount()
    cv.addEventListener("webglcontextlost", () => {
      if (off.signal.aborted) return
      paint = redraw()
      show()
    }, on)

    /* under: the open picture. over: the fan the hand moves. spare: the one it folds away onto. */
    let under: Layer, over: Layer, spare: Layer | null = null
    let scene: Scene = { W: 0, H: 0, dpr: 1, x: 0, y: 0, R: 1, from: 0 }
    let span = 0, n = 0, raf = 0, last = 0, seen = false, ready = false, text = 0
    let aim = 0, hand = 0, grip = 0, held = false, queue = 0, begun = false
    const fan = (pic: number, open: boolean): Layer => ({ fan: makeFan(n, span, open), pic: wrap(pic) })
    const share = () => over.fan.a[n] / span

    const name = (i: number) => {
      if (at.current === i) return
      at.current = i
      tell.current?.(i)
      window.clearTimeout(text)
      if (calm.matches) return setShown(i)
      setOut(true)
      text = window.setTimeout(() => {
        setShown(i)
        setOut(false)
      }, 170)
    }
    const show = () => {
      if (!scene.W || !under) return
      const t = clamp((share() - AJAR) / (1 - AJAR), 0, 1)
      const mix = t * t * (3 - 2 * t)
      const a = tables[under.pic]
      const b = tables[over.pic]
      const list = many && ready ? [under, over] : [under]
      if (many && ready && spare) list.push(spare)
      paint.draw(scene, list, a.map((v, i) => v + (b[i] - v) * mix))
      if (many) name(t > 0.5 ? over.pic : under.pic)
    }

    /** The open fan on top becomes the picture. The next one slides out from behind its stick. */
    const forward = () => {
      under = over
      over = fan(under.pic + 1, false)
      spare = null
      aim = AJAR * span
      hand = 0
    }
    /** The open picture becomes the fan in the hand, with the one before it underneath. */
    const back = () => {
      spare = over
      over = under
      under = fan(over.pic - 1, true)
      aim = hand = span
    }
    const jump = (by: number) => {
      const i = wrap(under.pic + by)
      under = fan(i, true)
      over = fan(i + 1, false)
      layFan(over.fan, AJAR * span)
      spare = null
      aim = hand = AJAR * span
      show()
    }

    const loop = (now: number) => {
      raf = 0
      const dt = clamp((now - last) / 1000, 0, 0.05)
      last = now
      grip += ((held ? 24 : 8) - grip) * (1 - Math.exp(-dt / 0.06))
      // A press eases the fan off; a hand moves it at once.
      const gap = aim - hand
      hand = held ? aim : Math.abs(gap) < 0.35 * dt ? aim : hand + gap * (1 - Math.exp(-dt / 0.2)) + Math.sign(gap) * 0.35 * dt
      let busy = runFan(over.fan, hand, grip, dt) + Math.abs(aim - over.fan.a[n])
      busy += runFan(under.fan, span, 9, dt)
      if (spare) {
        runFan(spare.fan, 0, 9, dt)
        if (spare.fan.a[n] < 0.004) spare = null
        busy += 1
      }
      if (!held) {
        const still = Math.abs(over.fan.v[n]) < (queue ? 1.2 : 0.02)
        if (aim === span && still && over.fan.a[n] > span * (queue ? 0.985 : 0.999)) {
          forward()
          busy = 1
        }
        if (queue && aim !== span && share() < AJAR * 1.6) {
          const by = Math.sign(queue)
          queue -= by
          turn(by)
          busy = 1
        }
      }
      show()
      if (seen && (busy > 0.004 || held)) raf = requestAnimationFrame(loop)
    }
    const wake = () => {
      if (raf || !seen || !ready || !many) return
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }
    /** Opens the next fan, or folds the top one back onto the one before. */
    const turn = (by: number) => {
      if (by > 0) aim = span
      else if (aim !== span && share() < AJAR * 1.6) {
        back()
        aim = AJAR * span
      } else aim = AJAR * span
    }
    ctl.current = {
      go(by) {
        if (!many || !ready) return
        begun = true
        if (calm.matches) return jump(by)
        const opening = aim === span
        const folding = !opening && share() > AJAR * 1.6
        // A second press the same way waits its turn; the other way turns the fan round.
        if ((by > 0 && opening) || (by < 0 && folding)) queue = clamp(queue + by, -3, 3)
        else {
          queue = 0
          turn(by)
        }
        wake()
      },
    }

    /** Width of the longest title, in ems. */
    const pen = document.createElement("canvas").getContext("2d")
    const widest = () => {
      if (!pen) return 5
      pen.font = "700 100px " + getComputedStyle(el).fontFamily
      const lines = items.flatMap((i) => i.title.split("\n"))
      return Math.max(1, ...lines.map((t) => pen.measureText(t).width / 100 - t.length * 0.01))
    }

    const size = () => {
      const W = el.clientWidth
      const H = el.clientHeight
      if (!W || !H) return
      const p = place(W, H)
      const m = clamp(Math.round((clamp(pleats, 12, 30) * p.span) / 2.1), 8, 34)
      el.style.setProperty("--ffg-edge", p.edge.toFixed(1) + "px")
      const low = Math.round(p.tall ? H - p.y - 150 : clamp(H * 0.075, 46, 74))
      const note = p.tall ? 17 : clamp(W * 0.015, 15, 24)
      el.style.setProperty("--ffg-low", low + "px")
      el.style.setProperty("--ffg-note", note + "px")
      el.style.setProperty("--ffg-size", titleSize(W, H, low, note, widest(), Math.max(1, ...items.map((i) => i.title.split("\n").length)), p) + "px")
      el.toggleAttribute("data-tall", p.tall)
      scene = { W, H, dpr: Math.min(window.devicePixelRatio || 1, 2), x: p.x, y: p.y, R: p.R, from: p.from }
      if (m !== n || Math.abs(span - p.span) > 1e-4) {
        const i = under ? under.pic : at.current
        const part = over && begun ? AJAR : hint && !calm.matches && !begun ? 0 : AJAR
        n = m
        span = p.span
        under = fan(i, true)
        over = fan(i + 1, false)
        layFan(over.fan, part * span)
        spare = null
        aim = AJAR * span
        hand = part * span
        held = false
        queue = 0
      }
      show()
      wake()
    }

    /* The hand holds the fan at the angle it took hold of. */
    let id = -1, downX = 0, downY = 0, angle = 0, from = 0, gain = 1, moved = false, flick = 0, when = 0
    const where = (e: PointerEvent) => {
      const b = el.getBoundingClientRect()
      return Math.atan2(scene.y - (e.clientY - b.top), e.clientX - b.left - scene.x) - scene.from
    }
    const down = (e: PointerEvent) => {
      if (e.button || id >= 0 || !many || !ready) return
      const b = el.getBoundingClientRect()
      const r = Math.hypot(e.clientX - b.left - scene.x, e.clientY - b.top - scene.y)
      const w = where(e)
      if (r > scene.R * 1.06 || w < -0.14 || w > span + 0.14) return
      id = e.pointerId
      downX = e.clientX
      downY = e.clientY
      angle = w
      moved = false
      flick = 0
      when = e.timeStamp
      try {
        pad.setPointerCapture(id)
      } catch {}
    }
    const move = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      const a = where(e)
      if (!moved) {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) < 5) return
        moved = true
        begun = true
        queue = 0
        const left = a > angle
        // At rest the pull decides: leftwards opens the next fan, rightwards folds this one away.
        if (!left && aim !== span && share() < AJAR * 1.6) back()
        from = over.fan.a[n]
        const room = left ? span - angle : angle
        gain = clamp((left ? span - from : from) / Math.max(room * 0.86, 0.05), 1, 2.4)
        angle = a
        held = true
        el.toggleAttribute("data-held", true)
      }
      const to = clamp(from + (a - angle) * gain, 0, span)
      const dt = Math.max(e.timeStamp - when, 1) / 1000
      flick += ((to - aim) / dt - flick) * 0.35
      when = e.timeStamp
      if (calm.matches) {
        layFan(over.fan, to)
        aim = to
        show()
      } else {
        aim = to
        wake()
      }
    }
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return
      id = -1
      if (!moved) {
        if (e.type === "pointerup") ctl.current?.go(1)
        return
      }
      held = false
      el.toggleAttribute("data-held", false)
      if (e.timeStamp - when > 90) flick = 0
      aim = aim + flick * 0.2 > span * 0.5 ? span : AJAR * span
      if (calm.matches) {
        layFan(over.fan, aim)
        jump(aim === span ? 1 : 0)
      }
      wake()
    }
    pad.addEventListener("pointerdown", down, on)
    pad.addEventListener("pointermove", move, on)
    pad.addEventListener("pointerup", up, on)
    pad.addEventListener("pointercancel", up, on)

    size()
    const ro = new ResizeObserver(size)
    ro.observe(el)
    // The words wait a moment for their font, so they never change size on screen.
    const words = () => {
      if (off.signal.aborted) return
      size()
      el.toggleAttribute("data-type", true)
    }
    const late = window.setTimeout(words, 700)
    const type = () => document.fonts.load("700 20px 'Familjen Grotesk'").then((f) => f.length > 0 && words())
    const sheet = document.querySelector('link[href="' + FONT_HREF + '"]')
    sheet?.addEventListener("load", () => void type().catch(() => {}), on)
    type().catch(() => {})
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) wake()
    }, { threshold: 0.3 })
    io.observe(el)
    const jobs = items.map((it, i) =>
      load(it.src).then((img) => {
        if (off.signal.aborted || !img) return
        photos[i] = img
        try {
          paint.picture(i, img)
        } catch {
          paint = redraw()
        }
        show()
      }),
    )
    // The fan comes in with its picture on it, never as blank paper.
    jobs[first].then(() => !off.signal.aborted && el.toggleAttribute("data-fan", true))
    Promise.all([jobs[first], jobs[wrap(first + 1)]]).then(() => {
      if (off.signal.aborted) return
      ready = true
      show()
      wake()
    })
    return () => {
      off.abort()
      seen = false
      cancelAnimationFrame(raf)
      window.clearTimeout(text)
      window.clearTimeout(late)
      ro.disconnect()
      io.disconnect()
      ctl.current = null
      paint.stop()
      cv.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, accent, sticks, pleats, hint, first, count])

  const keys = (e: React.KeyboardEvent) => {
    const by = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    if (!by) return
    e.preventDefault()
    ctl.current?.go(by)
  }
  const item = items[Math.min(shown, count - 1)]

  return (
    <section
      ref={root}
      className={"ffg-root" + (className ? " " + className : "")}
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={keys}
      style={{ height, backgroundColor: item?.color || "#f7b32b", color: ink, ...style }}
    >
      <style>{CSS}</style>
      <div ref={hold} className="ffg-hold" />
      {item ? (
        <>
          <div aria-live="polite">
            <div className="ffg-pic">
              <img src={item.src} alt={item.alt} width={1536} height={768} draggable={false} style={{ maxWidth: "none" }} />
            </div>
            <h2 className="ffg-name" data-out={out ? "" : undefined}>
              <span className="ffg-title">{item.href ? <a href={item.href}>{item.title}</a> : item.title}</span>
              {item.note ? <span className="ffg-note">{item.note}</span> : null}
            </h2>
          </div>
          {count > 1 ? (
            <div className="ffg-nav">
              <button type="button" onClick={() => ctl.current?.go(-1)}>{previousLabel}</button>
              <button type="button" onClick={() => ctl.current?.go(1)}>{nextLabel}</button>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
