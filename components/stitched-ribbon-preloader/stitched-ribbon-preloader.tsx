"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Stitched Ribbon Preloader
 *
 * "Kedhar" is laid down by one strip of cream cloth that unrolls across a black field, stroke
 * by stroke, in writing order. The whole piece is one WebGL2 fragment shader: every pixel finds
 * the strip under it (later strokes lie on top of earlier ones and shade them), then builds a
 * woven surface (warp and weft threads, slubs, soft folds and creases), hemmed sides and square
 * ends with a running stitch that is sewn in just behind the travelling roll, and film grain.
 * The strip breathes and drifts the whole time. At 100 it holds, then rolls back up from where
 * it started. No images, no external hosts. Reduced motion shows the finished word, still.
 */

export interface StitchedRibbonPreloaderProps {
  /** Accessible name for the progress bar. */
  label?: string
  /** Repeat the unrolling forever. Default true. When false it stops on the finished word. */
  loop?: boolean
  /** Any CSS length. Keep it definite: a percentage collapses inside an installed page. */
  height?: number | string
  /** Freeze the piece at this many seconds into the cycle (for stills and scrubbing). */
  time?: number
  /** Fired once when the counter first reaches 100. */
  onComplete?: () => void
  className?: string
}

// #region timeline
const BEATS = { sew: 3.9, hold: 1.7, unsew: 2.2, rest: 0.5 }
const CYCLE = BEATS.sew + BEATS.hold + BEATS.unsew + BEATS.rest
const smoother = (x: number) => x * x * x * (x * (x * 6 - 15) + 10)
const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
function frameAt(t: number, loop: boolean) {
  const c = loop ? ((t % CYCLE) + CYCLE) % CYCLE : Math.min(t, BEATS.sew + BEATS.hold)
  const u = clamp01(c / BEATS.sew)
  const head = 0.3 * u + 0.7 * smoother(u)
  const v = clamp01((c - BEATS.sew - BEATS.hold) / BEATS.unsew)
  const tail = 0.25 * v + 0.75 * smoother(v)
  const resting = c >= BEATS.sew + BEATS.hold + BEATS.unsew
  const pct = resting ? 0 : Math.round(head * 100)
  // the counter fades out while the strip rolls up and fades back in at 000, so 100 never snaps to 000
  const w = clamp01((c - BEATS.sew - BEATS.hold - BEATS.unsew) / BEATS.rest)
  const alpha = resting ? smoother(w) : 1 - smoother(clamp01(v * 1.6))
  return { head: resting ? 0 : head, tail: resting ? 0 : tail, pct, alpha, done: c >= BEATS.sew }
}
// #endregion timeline

type Pt = [number, number]
type Stroke = { p: Pt[]; smooth: boolean }

// Hand-set centre lines for K e d h a r, one ribbon width apart, in letter units (cap height = 1).
const BOWL: Pt[] = [[0.54, 0.46], [0.3, 0.6], [0.07, 0.42], [0.1, 0.14], [0.31, 0.01], [0.54, 0.1]]
const LETTERS: { x: number; rot: number; dy: number; strokes: Stroke[] }[] = [
  { x: 0, rot: -0.05, dy: 0, strokes: [
    { p: [[0, 1], [0, 0]], smooth: false },
    { p: [[0.66, 1], [0.05, 0.4], [0.74, 0]], smooth: false },
  ] },
  { x: 1.02, rot: 0.04, dy: 0.02, strokes: [
    { p: [[0.04, 0.3], [0.5, 0.33], [0.5, 0.5], [0.28, 0.6], [0.05, 0.47], [0.03, 0.2], [0.24, 0.02], [0.52, 0.09]], smooth: true },
  ] },
  { x: 1.92, rot: -0.03, dy: -0.02, strokes: [
    { p: BOWL, smooth: true },
    { p: [[0.54, 1.02], [0.54, 0]], smooth: false },
  ] },
  { x: 2.86, rot: 0.05, dy: 0.01, strokes: [
    { p: [[0, 1.02], [0, 0]], smooth: false },
    { p: [[0.0, 0.3], [0.2, 0.58], [0.44, 0.52], [0.5, 0.26], [0.5, 0]], smooth: true },
  ] },
  { x: 3.76, rot: -0.04, dy: -0.02, strokes: [
    { p: BOWL, smooth: true },
    { p: [[0.54, 0.6], [0.54, 0]], smooth: false },
  ] },
  { x: 4.7, rot: 0.03, dy: 0.015, strokes: [
    { p: [[0, 0.6], [0, 0]], smooth: false },
    { p: [[0.0, 0.3], [0.14, 0.55], [0.42, 0.6]], smooth: true },
  ] },
]

function catmull(p: Pt[], per: number): Pt[] {
  const out: Pt[] = []
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)]
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ])
    }
  }
  out.push(p[p.length - 1])
  return out
}

const STROKE_GAP = 0.6
const HALF_W = 0.096

function buildRibbon() {
  const segs: number[] = []
  const meta: number[] = []
  let L = 0
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9
  const place = (pt: Pt, l: (typeof LETTERS)[number]): Pt => {
    const c = Math.cos(l.rot), s = Math.sin(l.rot)
    const x = pt[0] * c - pt[1] * s, y = pt[0] * s + pt[1] * c + l.dy
    return [(l.x + x) * 1.32 + y * 0.12, y]
  }
  const boxes: number[] = []
  const ranges: number[] = []
  for (const l of LETTERS) {
    const firstSeg = segs.length / 4
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9
    for (const st of l.strokes) {
      const start = L
      const first = meta.length
      const pts = (st.smooth ? catmull(st.p, 4) : st.p).map((q) => place(q, l))
      for (let i = 0; i < pts.length - 1; i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[i + 1]
        const len = Math.hypot(bx - ax, by - ay)
        if (len < 1e-5) continue
        segs.push(ax, ay, bx, by)
        meta.push(L, start, len, 0)
        L += len
        bx0 = Math.min(bx0, ax, bx); bx1 = Math.max(bx1, ax, bx)
        by0 = Math.min(by0, ay, by); by1 = Math.max(by1, ay, by)
        // ink bounds: the strip's edges, a half-width either side of the centre line
        const ex = Math.abs(by - ay) / len * HALF_W, ey = Math.abs(bx - ax) / len * HALF_W
        minX = Math.min(minX, ax - ex, bx - ex); maxX = Math.max(maxX, ax + ex, bx + ex)
        minY = Math.min(minY, ay - ey, by - ey); maxY = Math.max(maxY, ay + ey, by + ey)
      }
      for (let k = first + 3; k < meta.length; k += 4) meta[k] = L
      // a stretch of empty length between strokes, so the travelling end lifts off one stroke
      // before it lays down the next, instead of spanning both
      L += STROKE_GAP
    }
    // each letter's box, padded by the strip's half-width, its rolled ends and the drift
    const pad = 0.2
    boxes.push(bx0 - pad, by0 - pad, bx1 + pad, by1 + pad)
    ranges.push(firstSeg, segs.length / 4)
  }
  const n = segs.length / 4
  const data = new Float32Array(n * 8)
  data.set(segs, 0)
  data.set(meta, n * 4)
  // measured: the breathing width and the joins carry the ink 0.22% of the word's width further
  // right than the centre-line bounds say, so the optical centre is nudged to match
  return { data, n, boxes: new Float32Array(boxes), ranges: new Int32Array(ranges), total: L - STROKE_GAP, cx: (minX + maxX) / 2 + (maxX - minX) * 0.0022, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY }
}

const VERT = `#version 300 es
in vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`

const FRAG = `#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D uT;
uniform vec2 uRes;
uniform vec2 uCen;
uniform float uScale, uTime, uHead, uTail, uW;
uniform vec4 uHeadPT, uTailPT; // where each travelling end is, and which way the strip runs there
uniform vec4 uBox[6];
uniform ivec2 uRange[6];
out vec4 outColor;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  for (int i = 0; i < 3; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return s;
}

// height of the cloth at (along, across): a flat strip with long soft folds, a few
// transverse creases and a lifted, turned-under rim
float height(float l, float cn){
  float rim = pow(abs(cn), 6.0) * -0.10;
  float swell = (fbm(vec2(l * 2.0, cn * 0.5 + 1.0)) - 0.5) * 1.1;
  float wave = sin(l * 4.2 + 2.6 * fbm(vec2(l * 1.3, 4.0))) * 0.16 * cn;
  float cmask = smoothstep(0.52, 0.7, fbm(vec2(l * 1.7, 8.0)));
  float crease = pow(abs(sin(l * 8.0 + fbm(vec2(l * 3.0, 2.0)) * 4.0)), 10.0) * 0.16 * cmask;
  return rim + swell + wave - crease;
}

// how far past the travelling ends a point of a segment lies (> 0 is cut away). Near an end the
// cut is one straight line across the strip, so a curve's short segments all agree on it.
float endCut(vec2 pw, vec4 m, float Lr, float Lp){
  float sEnd = m.x + m.z;
  // an end that sits in a gap between strokes has no direction (zw = 0): cut by length there
  bool hOn = dot(uHeadPT.zw, uHeadPT.zw) > 0.5, tOn = dot(uTailPT.zw, uTailPT.zw) > 0.5;
  float ch = m.x >= uHead ? Lp - uHead
    : (hOn && sEnd > uHead - 0.3 ? dot(pw - uHeadPT.xy, uHeadPT.zw) : max(Lr, Lp) - uHead);
  float ct = sEnd <= uTail ? uTail - Lp
    : (tOn && m.x < uTail + 0.3 ? dot(uTailPT.xy - pw, uTailPT.zw) : uTail - min(Lr, Lp));
  return max(ch, ct);
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * uRes) / uScale + uCen;
  vec2 pw = p;
  // slow cloth drift: a domain warp that never repeats exactly
  pw += 0.016 * vec2(
    sin(p.y * 2.1 + uTime * 0.7 + 1.3 * sin(p.x * 1.3 + uTime * 0.4)),
    cos(p.x * 1.7 + uTime * 0.6 + 1.1 * sin(p.y * 1.9 - uTime * 0.3)));

  float aa = 1.2 / uScale;
  const float ROLL = 0.15;
  const float LAYER = 0.6;

  // pass 1: the nearest edge anywhere, and the top layer under this pixel:
  // the strip is laid down in writing order, so the largest length along it lies on top
  float topL = -1e9, edgeNear = 1e9;
  for (int j = 0; j < 6; j++){
    vec4 bb = uBox[j];
    if (pw.x < bb.x || pw.y < bb.y || pw.x > bb.z || pw.y > bb.w) continue;
    for (int i = uRange[j].x; i < uRange[j].y; i++){
    vec4 s = texelFetch(uT, ivec2(i, 0), 0);
    vec4 m = texelFetch(uT, ivec2(i, 1), 0);
    vec2 ba = s.zw - s.xy;
    float hr = dot(pw - s.xy, ba) / dot(ba, ba);
    float h = clamp(hr, 0.0, 1.0);
    float d = length(pw - s.xy - ba * h);
    float Lr = m.x + hr * m.z;
    float Lp = m.x + h * m.z;
    float breath = 1.0 + 0.07 * sin(Lp * 5.5 - uTime * 1.3) + 0.04 * sin(Lp * 11.0 + uTime * 0.8);
    float roll = 1.0 + 0.12 * (1.0 - smoothstep(0.0, ROLL, uHead - Lp)) + 0.12 * (1.0 - smoothstep(0.0, ROLL, Lp - uTail));
    // stroke ends are cut square; the travelling ends are cut where the strip is, using the
    // extrapolated length only past a segment's far end so neighbours agree on a curve
    float cut = max(max(m.y - Lr, Lr - m.w), endCut(pw, m, Lr, Lp));
    float sd = max(d - uW * breath * roll, cut);
    if (sd < 0.0) topL = max(topL, Lp);
    edgeNear = min(edgeNear, sd);
    }
  }

  vec3 col = vec3(0.036, 0.033, 0.031);
  float vig = length((frag - 0.5 * uRes) / uRes.y);
  col += vec3(0.030, 0.026, 0.021) * (1.0 - smoothstep(0.0, 0.9, vig));

  if (edgeNear < aa * 2.0){
    // pass 2: the surface is the nearest segment within the top layer; layers above cast a shadow
    float best = 1e9, bL = 0.0, br = 0.0, bS = 0.0, bE = 0.0;
    vec2 bq = vec2(0.0), bt = vec2(1.0, 0.0);
    float upper = 1e9;
    for (int j = 0; j < 6; j++){
      vec4 bb = uBox[j];
      if (pw.x < bb.x || pw.y < bb.y || pw.x > bb.z || pw.y > bb.w) continue;
      for (int i = uRange[j].x; i < uRange[j].y; i++){
      vec4 s = texelFetch(uT, ivec2(i, 0), 0);
      vec4 m = texelFetch(uT, ivec2(i, 1), 0);
      vec2 ba = s.zw - s.xy;
      float hr = dot(pw - s.xy, ba) / dot(ba, ba);
      float h = clamp(hr, 0.0, 1.0);
      vec2 q = s.xy + ba * h;
      float d = length(pw - q);
      float Lr = m.x + hr * m.z;
      float Lp = m.x + h * m.z;
      float breath = 1.0 + 0.07 * sin(Lp * 5.5 - uTime * 1.3) + 0.04 * sin(Lp * 11.0 + uTime * 0.8);
      float roll = 1.0 + 0.12 * (1.0 - smoothstep(0.0, ROLL, uHead - Lp)) + 0.12 * (1.0 - smoothstep(0.0, ROLL, Lp - uTail));
      float r = uW * breath * roll;
      float sd = max(d - r, max(max(m.y - Lr, Lr - m.w), endCut(pw, m, Lr, Lp)));
      if (Lp > topL + LAYER) { upper = min(upper, sd); continue; }
      if (Lp < topL - LAYER) continue;
      if (sd < best){ best = sd; bL = Lp; br = r; bq = q; bt = normalize(ba); bS = m.y; bE = m.w; }
      }
    }

    float cover = 1.0 - smoothstep(-aa, aa, best + (vnoise(pw * 90.0) - 0.5) * 0.006);
    vec2 nrm = vec2(-bt.y, bt.x);
    // signed distance across the strip: continuous through the joins of a curve
    float cs = sign(dot(pw - bq, nrm) + 1e-6) * length(pw - bq);
    float cn = clamp(cs / max(br, 1e-4), -1.0, 1.0);
    float l = bL;

    // threads: ~4 px apart, or 1/22 of the strip, whichever is larger, faded before they alias
    float period = max(4.0 / uScale, 2.0 * uW / 22.0);
    float f = 6.28318 / period;
    float fade = 1.0 - smoothstep(1.5, 2.6, f / uScale);
    float weave = 0.5 + 0.5 * sin(l * f) * sin(cs * f) * fade;
    float slub = vnoise(vec2(l * 38.0, cs * 520.0)) * 0.6 + vnoise(vec2(l * 520.0, cs * 36.0)) * 0.4;
    float mott = fbm(vec2(l * 3.0, cn * 0.8) + 7.0);

    // the flat strip's folds and creases, lit from the upper left
    float e = 0.004;
    float h0 = height(l, cn);
    float hl = height(l + e, cn);
    float hc = height(l, clamp(cn + e / max(br, 1e-4), -1.0, 1.0));
    vec2 grad = vec2((hl - h0) / e, (hc - h0) / e) * 0.07;
    vec3 n = normalize(vec3(-bt * grad.x - nrm * grad.y, 1.0));

    // the rolled ends: where the strip is still wound up, it curves over like a bolt of cloth
    float xh = (uHead - l) / ROLL;
    float xt = (l - uTail) / ROLL;
    float rh = 1.0 - smoothstep(0.85, 1.0, xh);
    float rt = 1.0 - smoothstep(0.85, 1.0, xt);
    // shaded as a cylinder lying across the strip: a dark lip where it meets the cloth, a lit crown
    float cylH = sin(clamp(xh, 0.0, 1.0) * 3.14159);
    float cylT = sin(clamp(xt, 0.0, 1.0) * 3.14159);
    float rollLum = mix(1.0, 0.66 + 0.44 * pow(cylH, 0.6), rh * step(xh, 1.0));
    rollLum *= mix(1.0, 0.66 + 0.44 * pow(cylT, 0.6), rt * step(xt, 1.0) * step(-0.1, uTail));

    vec3 Ld = normalize(vec3(-0.45, 0.62, 0.64));
    float diff = clamp(dot(n, Ld), 0.0, 1.0);
    float sheen = pow(clamp(dot(n, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 14.0);

    vec3 cloth = vec3(0.94, 0.90, 0.81);
    vec3 stain = vec3(0.80, 0.74, 0.63);
    vec3 base = mix(cloth, stain, smoothstep(0.35, 0.8, mott) * 0.45);
    base *= 0.955 + 0.045 * weave + 0.07 * (slub - 0.5);

    // hems: turned-under sides and square ends, each with a dashed running stitch
    float ae = min(l - bS, bE - l);
    float endN = clamp(1.0 - ae / max(br, 1e-4), 0.0, 1.0);
    float edge = max(smoothstep(0.78, 1.0, abs(cn)), smoothstep(0.8, 1.0, endN));
    base *= 1.0 - 0.14 * edge;
    float seamSide = (1.0 - smoothstep(0.025, 0.075, abs(abs(cn) - 0.8))) * step(endN, 0.84);
    float dashSide = smoothstep(0.0, 0.12, fract(l / 0.07)) * (1.0 - smoothstep(0.52, 0.64, fract(l / 0.07)));
    float seamEnd = (1.0 - smoothstep(0.03, 0.08, abs(endN - 0.8))) * step(abs(cn), 0.8);
    float dashEnd = smoothstep(0.0, 0.12, fract(cs / 0.07)) * (1.0 - smoothstep(0.52, 0.64, fract(cs / 0.07)));
    // stitches are sewn in just behind the travelling end
    float sewn = 1.0 - smoothstep(uHead - 0.9, uHead - 0.25, l);
    vec3 thread = vec3(0.56, 0.48, 0.38) * (0.92 + 0.16 * weave);
    base = mix(base, thread, max(seamSide * dashSide, seamEnd * dashEnd) * 0.92 * sewn);

    float light = (0.52 + 0.55 * diff) * rollLum;
    vec3 lit = base * light + vec3(1.0, 0.95, 0.85) * sheen * 0.05;
    lit *= 1.0 - 0.10 * pow(abs(cn), 4.0);
    // the flat strip darkens where a roll is about to lie on it, and under any layer above it
    float tailOn = step(-0.1, uTail);
    lit *= 1.0 - 0.22 * step(1.0, xh) * (1.0 - smoothstep(1.0, 1.7, xh));
    lit *= 1.0 - 0.22 * step(1.0, xt) * (1.0 - smoothstep(1.0, 1.7, xt)) * tailOn;
    float shadow = exp(-max(upper, 0.0) * 55.0) * step(upper, 1e8);
    lit *= 1.0 - 0.45 * shadow;
    col = mix(col, lit, cover);
    // the anti-aliased rim of a layer above
    float upperCover = 1.0 - smoothstep(-aa, aa, upper);
    col = mix(col, cloth * 0.78, upperCover * cover);
  }

  // film grain, also dithers the dark field so it never bands
  col += (hash(frag + fract(uTime) * 91.7) - 0.5) * 0.045;
  col += (hash(frag * 1.7 + 3.1) - 0.5) * 0.012;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`
export default function StitchedRibbonPreloader({
  label = "Loading Kedhar's portfolio",
  loop = true,
  height = "100svh",
  time,
  onComplete,
  className,
}: StitchedRibbonPreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const root = rootRef.current
    if (!canvas || !root) return
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" })
    if (!gl) {
      setFallback(true)
      return
    }

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null
    }
    const vs = compile(gl.VERTEX_SHADER, VERT)
    const fs = compile(gl.FRAGMENT_SHADER, FRAG)
    const prog = gl.createProgram()!
    if (!vs || !fs) {
      setFallback(true)
      return
    }
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      setFallback(true)
      return
    }
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "aPos")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const ribbon = buildRibbon()
    const tex = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ribbon.n, 2, 0, gl.RGBA, gl.FLOAT, ribbon.data)

    const U = (n: string) => gl.getUniformLocation(prog, n)
    const uT = U("uT"), uRes = U("uRes"), uCen = U("uCen")
    const uScale = U("uScale"), uTime = U("uTime"), uHead = U("uHead"), uTail = U("uTail"), uW = U("uW")
    gl.uniform1i(uT, 0)
    gl.uniform4fv(U("uBox"), ribbon.boxes)
    gl.uniform2iv(U("uRange"), ribbon.ranges)
    gl.uniform2f(uCen, ribbon.cx, ribbon.cy)

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let scale = 1
    let completed = false
    let lastPct = -1

    const resize = () => {
      const cssW = Math.max(1, root.clientWidth)
      const cssH = Math.max(1, root.clientHeight)
      let dpr = Math.min(window.devicePixelRatio || 1, 2)
      while (cssW * cssH * dpr * dpr > 2.6e6 && dpr > 1) dpr -= 0.25
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      // the word fills 80% of the width, never more than 44% of the height
      scale = Math.min((canvas.width * 0.8) / ribbon.w, (canvas.height * 0.44) / ribbon.h)
    }

    // the strip's centre point and direction at length L (far away when L lies in a gap)
    const pointAt = (L: number): [number, number, number, number] => {
      const d = ribbon.data, n = ribbon.n
      for (let i = 0; i < n; i++) {
        const L0 = d[n * 4 + i * 4], len = d[n * 4 + i * 4 + 2]
        if (L >= L0 && L <= L0 + len) {
          const t = (L - L0) / len
          const ax = d[i * 4], ay = d[i * 4 + 1], bx = d[i * 4 + 2], by = d[i * 4 + 3]
          return [ax + (bx - ax) * t, ay + (by - ay) * t, (bx - ax) / len, (by - ay) / len]
        }
      }
      return [0, 0, 0, 0]
    }
    const uHeadPT = U("uHeadPT"), uTailPT = U("uTailPT")

    const draw = (time: number, headL: number, tailL: number) => {
      gl.uniform4fv(uHeadPT, pointAt(headL))
      gl.uniform4fv(uTailPT, pointAt(tailL))
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uScale, scale)
      gl.uniform1f(uTime, time)
      gl.uniform1f(uHead, headL)
      gl.uniform1f(uTail, tailL)
      gl.uniform1f(uW, HALF_W)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const setCount = (pct: number, alpha = 1) => {
      if (barRef.current) barRef.current.style.opacity = String(alpha)
      if (pct === lastPct) return
      lastPct = pct
      if (countRef.current) countRef.current.textContent = String(pct).padStart(3, "0")
      barRef.current?.setAttribute("aria-valuenow", String(pct))
    }

    const toL = (head: number, tail: number): [number, number] => [
      -0.2 + (ribbon.total + 0.4) * head,
      -0.2 + (ribbon.total + 0.4) * tail,
    ]

    let raf = 0
    let visible = true
    const t0 = performance.now()
    let shift = 0
    let hiddenAt = 0

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (!visible) return
      const t = (now - t0) / 1000 - shift
      const f = frameAt(t, loop)
      const [hL, tL] = toL(f.head, f.tail)
      draw(now / 1000, hL, tL)
      setCount(f.pct, f.alpha)
      if (f.done && !completed) {
        completed = true
        onCompleteRef.current?.()
      }
    }

    const still = () => {
      if (time === undefined) {
        const [hL, tL] = toL(1, 0)
        draw(2.0, hL, tL)
        setCount(100)
      } else {
        const f = frameAt(time, loop)
        const [hL, tL] = toL(f.head, f.tail)
        draw(time + 1.0, hL, tL)
        setCount(f.pct, f.alpha)
      }
    }

    resize()
    if (reduce || time !== undefined) still()
    else raf = requestAnimationFrame(frame)

    const ro = new ResizeObserver(() => {
      resize()
      if (reduce || time !== undefined) still()
    })
    ro.observe(root)

    const io = new IntersectionObserver(([e]) => {
      const now = performance.now()
      if (!e.isIntersecting && visible) hiddenAt = now
      if (e.isIntersecting && !visible && hiddenAt) shift += (now - hiddenAt) / 1000
      visible = e.isIntersecting
    })
    io.observe(root)

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      gl.deleteTexture(tex)
      gl.deleteBuffer(buf)
      gl.deleteProgram(prog)
    }
  }, [loop, time])

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height,
        overflow: "hidden",
        background: "#090807",
        color: "#e9dfcf",
        isolation: "isolate",
      }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: fallback ? "none" : "block", maxWidth: "none" }}
      />
      {fallback && (
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            display: "grid",
            placeItems: "center",
            fontFamily: "ui-rounded, 'Segoe Print', 'Bradley Hand', cursive",
            fontSize: "clamp(56px, 16vw, 200px)",
            letterSpacing: "0.02em",
            color: "#e8dcc6",
          }}
        >
          Kedhar
        </div>
      )}
      <div
        ref={barRef}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        style={{
          position: "absolute",
          left: "50%",
          bottom: "10%",
          transform: "translateX(-50%)",
          fontFamily: "ui-monospace, 'SF Mono', 'Cascadia Mono', Menlo, Consolas, monospace",
          fontSize: 13,
          letterSpacing: "0.28em",
          fontVariantNumeric: "tabular-nums",
          color: "rgba(233,223,207,0.6)",
          whiteSpace: "nowrap",
        }}
      >
        <span ref={countRef}>000</span>
      </div>
    </div>
  )
}
