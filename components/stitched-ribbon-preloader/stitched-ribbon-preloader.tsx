"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Stitched Ribbon Preloader
 *
 * "Kedhar" is laid down in strips of cream cloth on a black field, stroke by stroke, in writing
 * order, while a needle draws a loose white thread along under the word. The whole piece is one
 * WebGL2 fragment shader: every pixel finds the strip under it. Strips fold over at sharp
 * corners (the next piece lies on top and shades the one below) and twist through the bowls, so
 * the underside turns up. Each strip carries a woven surface with slubs and broad soft folds, a
 * faint pearly sheen, hemmed sides and square ends with a fine running stitch that is sewn in
 * just behind the travelling roll. At 100 it holds, then rolls back up from where it started.
 * No images, no external hosts. Reduced motion shows the finished word, still.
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
/** smooth: a curve through the points. fold: this piece is folded over the end of the one before
 * (it starts on top of it, a hair later). twist: a full twist, centre and span as fractions. */
type Stroke = { p: Pt[]; smooth?: boolean; fold?: boolean; twist?: [number, number] }

// Hand-set centre lines for K e d h a r in letter units (cap height = 1): condensed, tall stems,
// straight strips that fold at sharp corners, bowls that twist.
const BOWL: Pt[] = [[0.45, 0.5], [0.27, 0.61], [0.08, 0.5], [0.02, 0.28], [0.12, 0.07], [0.31, 0.0], [0.47, 0.1]]
const LETTERS: { x: number; rot: number; dy: number; strokes: Stroke[] }[] = [
  { x: 0, rot: 0.025, dy: 0, strokes: [
    { p: [[0, 1], [0, 0]] },
    { p: [[0.5, 0.97], [0.06, 0.44]] },
    { p: [[0.09, 0.53], [0.55, 0]], fold: true },
  ] },
  { x: 0.7, rot: -0.05, dy: 0.015, strokes: [
    { p: [[0.02, 0.3], [0.47, 0.3]] },
    { p: [[0.48, 0.22], [0.46, 0.46], [0.28, 0.61], [0.08, 0.53], [0.01, 0.3], [0.1, 0.08], [0.3, 0.0], [0.5, 0.08]], smooth: true, fold: true },
  ] },
  { x: 1.38, rot: 0.035, dy: -0.01, strokes: [
    { p: BOWL, smooth: true, twist: [0.42, 0.5] },
    { p: [[0.48, 1.04], [0.48, 0]] },
  ] },
  { x: 2.06, rot: -0.03, dy: 0.01, strokes: [
    { p: [[0, 1.05], [0, 0]] },
    { p: [[0.02, 0.36], [0.1, 0.53], [0.27, 0.61], [0.43, 0.53], [0.48, 0.32], [0.48, 0]], smooth: true },
  ] },
  { x: 2.74, rot: 0.05, dy: 0.02, strokes: [
    { p: BOWL, smooth: true, twist: [0.6, 0.46] },
    { p: [[0.48, 0.63], [0.48, 0]] },
  ] },
  { x: 3.4, rot: -0.04, dy: -0.005, strokes: [
    { p: [[0, 0.63], [0, 0]] },
    { p: [[0.02, 0.34], [0.1, 0.52], [0.25, 0.61], [0.4, 0.62]], smooth: true },
    { p: [[0.36, 0.67], [0.47, 0.47]], fold: true },
  ] },
]

// A loose white thread under the word, in word units, drawn along by a needle as the strip is sewn.
const THREAD: Pt[] = [[-0.26, -0.2], [0.0, -0.13], [0.36, -0.02], [0.7, 0.1], [0.98, -0.02], [1.4, -0.14], [1.86, -0.06], [2.2, 0.22], [2.6, 0.1], [3.0, -0.13], [3.46, -0.12], [3.84, 0.02], [4.06, 0.1]]
const NEEDLE = 0.17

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

const STROKE_GAP = 0.4
const FOLD_GAP = 0.05
const HALF_W = 0.088

function buildRibbon() {
  const segs: number[] = []
  const meta: number[] = []
  const twists: number[] = []
  let L = 0
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9
  const place = (pt: Pt, l: (typeof LETTERS)[number]): Pt => {
    const c = Math.cos(l.rot), s = Math.sin(l.rot)
    return [l.x + pt[0] * c - pt[1] * s, pt[0] * s + pt[1] * c + l.dy]
  }
  const boxes: number[] = []
  const ranges: number[] = []
  let firstStroke = true
  for (const l of LETTERS) {
    const firstSeg = segs.length / 4
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9
    for (const st of l.strokes) {
      // a stretch of empty length before each stroke, so the travelling end lifts off one stroke
      // before it lays down the next; a fold is the same strip turned over, so its gap is tiny
      if (!firstStroke) L += st.fold ? FOLD_GAP : STROKE_GAP
      firstStroke = false
      const start = L
      const first = meta.length
      const pts = (st.smooth ? catmull(st.p, 6) : st.p).map((q) => place(q, l))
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
      const S = L - start
      for (let k = first + 3; k < meta.length; k += 4) meta[k] = L
      for (let k = first; k < meta.length; k += 4)
        twists.push(st.twist ? start + st.twist[0] * S : 0, st.twist ? st.twist[1] * S : 0, 0, 0)
    }
    // each letter's box, padded by the strip's widest (breathing, rolled) half-width and the drift
    const pad = HALF_W * 1.4 + 0.03
    boxes.push(bx0 - pad, by0 - pad, bx1 + pad, by1 + pad)
    ranges.push(firstSeg, segs.length / 4)
  }
  // the thread and needle count toward the ink too: they hang below and run past the last letter
  for (const [x, y] of THREAD) {
    minX = Math.min(minX, x - 0.02); maxX = Math.max(maxX, x + 0.02)
    minY = Math.min(minY, y - 0.03); maxY = Math.max(maxY, y + 0.03)
  }
  const [ex0, ey0] = THREAD[THREAD.length - 2], [ex1, ey1] = THREAD[THREAD.length - 1]
  const el = Math.hypot(ex1 - ex0, ey1 - ey0)
  maxX = Math.max(maxX, ex1 + ((ex1 - ex0) / el) * NEEDLE)
  // measured: the needle's taper, the drift and the cloth's soft edges put the finished ink 0.26% of
  // the word's width further right than these bounds say, so the centre is nudged to match
  const n = segs.length / 4
  const data = new Float32Array(n * 12)
  data.set(segs, 0)
  data.set(meta, n * 4)
  data.set(twists, n * 8)
  return { data, n, boxes: new Float32Array(boxes), ranges: new Int32Array(ranges), total: L, cx: (minX + maxX) / 2 + (maxX - minX) * 0.0026, cy: (minY + maxY) / 2, w: maxX - minX, h: maxY - minY }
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
uniform vec4 uThr[96];      // thread segments, a.xy b.xy, evenly spaced along it
uniform int uThrN;
uniform vec4 uThrBox;
uniform vec4 uThrChunk[12]; // a box around each run of 8 thread segments, padded for the shadow
uniform vec3 uThrRange;     // shown from x to y; z = the thread's length
uniform vec4 uNeedle;       // eye end xy, direction zw
uniform float uNeedleA;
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

// height of the cloth at (along, across): long soft folds, a few transverse creases and a
// turned-under rim. Broad and low: the cloth gets its body from folds along it, not a dome.
float height(float l, float cn){
  float rim = pow(abs(cn), 6.0) * -0.10;
  float swell = (fbm(vec2(l * 1.6, cn * 0.5 + 1.0)) - 0.5) * 1.3;
  float wave = sin(l * 3.4 + 2.6 * fbm(vec2(l * 1.1, 4.0))) * 0.2 * cn;
  // soft cross-folds: broad ridges laid across the strip at a drifting slant, about one per letter
  // height, with rounded crests (no sharp creases: those read as satin or paper)
  float slant = 0.6 + 0.9 * (fbm(vec2(l * 0.7, 5.0)) - 0.5);
  float fp = 0.5 + 0.5 * sin(l * 3.6 + cn * slant + 3.0 * fbm(vec2(l * 0.9, 4.0)));
  float fold = fp * fp * (3.0 - 2.0 * fp) * 1.6;
  return rim + swell + wave + fold;
}

// a full twist over the span: the strip narrows to an edge, shows its back, and turns back again.
// It is laid flat and settles into the twist once the roll has passed, and lies flat again
// before the roll-up reaches it, so a travelling end never has to cut through a pinch.
float twistAt(float L, vec4 tw){
  if (tw.y <= 0.0) return 0.0;
  float a = tw.x - 0.5 * tw.y, b = tw.x + 0.5 * tw.y;
  float amt = smoothstep(b + 0.05, b + 0.55, uHead) * (1.0 - smoothstep(a - 0.6, a - 0.1, uTail));
  return 6.28318 * amt * smoothstep(a, b, L);
}

// how far past the travelling ends a point of a segment lies (> 0 is cut away). Near an end the
// cut is one straight line across the strip, so a curve's short segments all agree on it; a
// segment that runs another way (the leg before a sharp turn) is cut by length instead.
float endCut(vec2 pw, vec4 m, float Lr, float Lp, vec2 dir){
  float sEnd = m.x + m.z;
  bool hOn = dot(uHeadPT.zw, uHeadPT.zw) > 0.5 && dot(dir, uHeadPT.zw) > 0.85;
  bool tOn = dot(uTailPT.zw, uTailPT.zw) > 0.5 && dot(dir, uTailPT.zw) > 0.85;
  float ch = m.x >= uHead ? Lp - uHead
    : (hOn && sEnd > uHead - 0.3 ? dot(pw - uHeadPT.xy, uHeadPT.zw) : max(Lr, Lp) - uHead);
  float ct = sEnd <= uTail ? uTail - Lp
    : (tOn && m.x < uTail + 0.3 ? dot(uTailPT.xy - pw, uTailPT.zw) : uTail - min(Lr, Lp));
  return max(ch, ct);
}

float sdNeedle(vec2 p, out float across, out float along){
  vec2 d = uNeedle.zw;
  vec2 q = p - uNeedle.xy;
  along = dot(q, d) / ${NEEDLE.toFixed(3)};
  float t = clamp(along, 0.0, 1.0);
  float r = mix(0.0105, 0.0016, t * t);
  vec2 perp = q - d * t * ${NEEDLE.toFixed(3)};
  across = dot(perp, vec2(-d.y, d.x)) / r;
  return length(perp) - r;
}

void main(){
  vec2 frag = gl_FragCoord.xy;
  vec2 p = (frag - 0.5 * uRes) / uScale + uCen;
  vec2 pw = p;
  // slow cloth drift: a domain warp that never repeats exactly
  pw += 0.012 * vec2(
    sin(p.y * 2.1 + uTime * 0.7 + 1.3 * sin(p.x * 1.3 + uTime * 0.4)),
    cos(p.x * 1.7 + uTime * 0.6 + 1.1 * sin(p.y * 1.9 - uTime * 0.3)));

  float aa = 1.1 / uScale;
  const float ROLL = 0.15;
  const float LAYER = 0.6;

  // pass 1: the top layer under this pixel. The strip is laid in writing order, so the largest
  // length along it lies on top. Off the strip, the nearest piece owns the anti-aliased rim.
  float topL = -1e9, topS = -1.0, edgeNear = 1e9, nearL = 0.0, nearS = -1.0;
  for (int j = 0; j < 6; j++){
    vec4 bb = uBox[j];
    if (pw.x < bb.x || pw.y < bb.y || pw.x > bb.z || pw.y > bb.w) continue;
    for (int i = uRange[j].x; i < uRange[j].y; i++){
    vec4 s = texelFetch(uT, ivec2(i, 0), 0);
    vec4 m = texelFetch(uT, ivec2(i, 1), 0);
    vec4 tw = texelFetch(uT, ivec2(i, 2), 0);
    vec2 ba = s.zw - s.xy;
    float hr = dot(pw - s.xy, ba) / dot(ba, ba);
    float h = clamp(hr, 0.0, 1.0);
    float d = length(pw - s.xy - ba * h);
    float Lr = m.x + hr * m.z;
    float Lp = m.x + h * m.z;
    float breath = 1.0 + 0.05 * sin(Lp * 5.5 - uTime * 1.3) + 0.03 * sin(Lp * 11.0 + uTime * 0.8);
    float roll = 1.0 + 0.12 * (1.0 - smoothstep(0.0, ROLL, uHead - Lp)) + 0.12 * (1.0 - smoothstep(0.0, ROLL, Lp - uTail));
    float tws = max(abs(cos(twistAt(clamp(Lr, m.y, m.w), tw))), 0.14);
    float cut = max(max(m.y - Lr, Lr - m.w), endCut(pw, m, Lr, Lp, ba / m.z));
    float sd = max(d - uW * breath * roll * tws, cut);
    if (sd < 0.0 && Lp > topL){ topL = Lp; topS = m.y; }
    if (sd < edgeNear){ edgeNear = sd; nearL = Lp; nearS = m.y; }
    }
  }
  if (topS < -0.5){ topL = nearL; topS = nearS; }

  vec3 col = vec3(0.0);
  vec3 cloth = vec3(0.965, 0.94, 0.885);

  if (edgeNear < aa * 2.0){
    // pass 2: the surface is the nearest segment of the top piece; later pieces cast a shadow
    float best = 1e9, bL = 0.0, br = 0.0, bS = 0.0, bE = 0.0, bTh = 0.0;
    vec2 bq = vec2(0.0), bt = vec2(1.0, 0.0), bt2 = vec2(1.0, 0.0);
    float upper = 1e9, second = 1e9;
    vec2 qU = pw + vec2(1.0, 0.0);
    for (int j = 0; j < 6; j++){
      vec4 bb = uBox[j];
      if (pw.x < bb.x || pw.y < bb.y || pw.x > bb.z || pw.y > bb.w) continue;
      for (int i = uRange[j].x; i < uRange[j].y; i++){
      vec4 s = texelFetch(uT, ivec2(i, 0), 0);
      vec4 m = texelFetch(uT, ivec2(i, 1), 0);
      vec4 tw = texelFetch(uT, ivec2(i, 2), 0);
      vec2 ba = s.zw - s.xy;
      float hr = dot(pw - s.xy, ba) / dot(ba, ba);
      float h = clamp(hr, 0.0, 1.0);
      vec2 q = s.xy + ba * h;
      float d = length(pw - q);
      float Lr = m.x + hr * m.z;
      float Lp = m.x + h * m.z;
      float breath = 1.0 + 0.05 * sin(Lp * 5.5 - uTime * 1.3) + 0.03 * sin(Lp * 11.0 + uTime * 0.8);
      float roll = 1.0 + 0.12 * (1.0 - smoothstep(0.0, ROLL, uHead - Lp)) + 0.12 * (1.0 - smoothstep(0.0, ROLL, Lp - uTail));
      float th = twistAt(clamp(Lr, m.y, m.w), tw);
      float r = uW * breath * roll * max(abs(cos(th)), 0.14);
      float sd = max(d - r, max(max(m.y - Lr, Lr - m.w), endCut(pw, m, Lr, Lp, ba / m.z)));
      bool same = abs(m.y - topS) < 1e-4;
      if (!same || Lp > topL + LAYER){ if (Lp > topL && sd < upper){ upper = sd; qU = q; } continue; }
      if (Lp < topL - LAYER) continue;
      if (sd < best){ second = best; bt2 = bt; best = sd; bL = Lp; br = r; bq = q; bt = ba / m.z; bS = m.y; bE = m.w; bTh = th; }
      else if (sd < second){ second = sd; bt2 = ba / m.z; }
      }
    }

    float cover = 1.0 - smoothstep(-aa, aa, best + (vnoise(pw * 90.0) - 0.5) * 0.005);
    // near a join, light by the average of both segments' directions, so a curve shades smoothly
    // instead of in steps (the cross-strip coordinate still uses the nearest segment)
    vec2 btL = normalize(mix(bt, bt2, 0.5 * (1.0 - smoothstep(0.0, 0.03, second - best)) * step(0.0, dot(bt, bt2))));
    vec2 nrm = vec2(-bt.y, bt.x);
    vec2 nrmL = vec2(-btL.y, btL.x);
    // signed distance across the strip: continuous through the joins of a curve; a twist squeezes
    // the hems and stitches into the pinch with it
    float cs = sign(dot(pw - bq, nrm) + 1e-6) * length(pw - bq);
    float cn = clamp(cs / max(br, 1e-4), -1.0, 1.0);
    float l = bL;
    float ct = cos(bTh), st = sin(bTh);
    float front = step(0.0, ct);

    // threads: ~4 px apart, or 1/22 of the strip, whichever is larger, faded before they alias
    float period = max(4.0 / uScale, 2.0 * uW / 22.0);
    float f = 6.28318 / period;
    float fade = 1.0 - smoothstep(1.5, 2.6, f / uScale);
    float weave = 0.5 + 0.5 * sin(l * f) * sin(cs * f) * fade;
    float slub = vnoise(vec2(l * 38.0, cs * 520.0)) * 0.6 + vnoise(vec2(l * 520.0, cs * 36.0)) * 0.4;
    float mott = fbm(vec2(l * 3.0, cn * 0.8) + 7.0);

    // the strip's folds and creases, its gentle bow across, and the tilt of a twist
    float e = 0.004;
    float h0 = height(l, cn);
    float hl = height(l + e, cn);
    float hc = height(l, clamp(cn + e / max(br, 1e-4), -1.0, 1.0));
    vec2 grad = vec2((hl - h0) / e, (hc - h0) / e) * 0.07;
    vec3 face = sign(ct + 1e-4) * vec3(nrmL * st, ct);
    vec3 n = normalize(face + vec3(-btL * grad.x - nrmL * grad.y + nrmL * cn * (0.05 + 0.04 * sin(l * 1.7 + 1.0)), 0.0));

    // the rolled ends: where the strip is still wound up, it curves over like a bolt of cloth
    // measured from the straight cut line where there is one, so the roll is one clean cylinder
    // across a curve instead of a fan of facets
    float xh = (uHead - l) / ROLL;
    float xt = (l - uTail) / ROLL;
    // blended in near each end (never switched), so there is no seam where it hands over
    float wH = step(0.5, dot(uHeadPT.zw, uHeadPT.zw)) * step(0.0, dot(btL, uHeadPT.zw)) * (1.0 - smoothstep(0.2, 0.4, abs(uHead - l)));
    float wT = step(0.5, dot(uTailPT.zw, uTailPT.zw)) * step(0.0, dot(btL, uTailPT.zw)) * (1.0 - smoothstep(0.2, 0.4, abs(l - uTail)));
    xh = mix(xh, dot(uHeadPT.xy - pw, uHeadPT.zw) / ROLL, wH);
    xt = mix(xt, dot(pw - uTailPT.xy, uTailPT.zw) / ROLL, wT);
    float rh = 1.0 - smoothstep(0.85, 1.0, xh);
    float rt = 1.0 - smoothstep(0.85, 1.0, xt);
    float cylH = sin(clamp(xh, 0.0, 1.0) * 3.14159);
    float cylT = sin(clamp(xt, 0.0, 1.0) * 3.14159);
    float rollLum = mix(1.0, 0.7 + 0.4 * pow(cylH, 0.6), rh * step(xh, 1.0));
    rollLum *= mix(1.0, 0.7 + 0.4 * pow(cylT, 0.6), rt * step(xt, 1.0) * step(-0.1, uTail));

    vec3 Ld = normalize(vec3(-0.42, 0.58, 0.7));
    float diff = clamp(dot(n, Ld), 0.0, 1.0);
    float spec = pow(clamp(dot(n, normalize(Ld + vec3(0.0, 0.0, 1.0))), 0.0, 1.0), 10.0);

    vec3 stain = vec3(0.84, 0.79, 0.7);
    vec3 base = mix(cloth, stain, smoothstep(0.4, 0.85, mott) * 0.4);
    base *= 0.96 + 0.04 * weave + 0.06 * (slub - 0.5);
    // the back of the cloth, where a twist turns it up: a little greyer and cooler
    base *= mix(vec3(0.9, 0.91, 0.94), vec3(1.0), front);
    // broad shadows of the folds along the strip
    base *= mix(0.87, 1.04, smoothstep(0.25, 0.75, fbm(vec2(l * 1.7 + 3.0, cn * 0.7))));

    // hems: the turned-under fold just inside each side and end, and a fine running stitch
    float ae = min(l - bS, bE - l);
    float endN = clamp(1.0 - ae / max(br, 1e-4), 0.0, 1.0);
    float hemW = max(0.045, 0.9 * aa / max(br, 1e-4));
    base *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, hemW, abs(abs(cn) - 0.94))) * step(endN, 0.94);
    base *= 1.0 - 0.12 * (1.0 - smoothstep(0.0, hemW, abs(endN - 0.94))) * step(abs(cn), 0.94);
    float stW = max(0.032, 0.7 * aa / max(br, 1e-4));
    float dashP = 0.038;
    float dashFade = smoothstep(3.0, 6.0, dashP * uScale);
    float dSide = smoothstep(0.0, 0.1, fract(l / dashP)) * (1.0 - smoothstep(0.55, 0.65, fract(l / dashP)));
    float dEnd = smoothstep(0.0, 0.1, fract(cs / dashP)) * (1.0 - smoothstep(0.55, 0.65, fract(cs / dashP)));
    float seamSide = (1.0 - smoothstep(0.0, stW, abs(abs(cn) - 0.8))) * step(endN, 0.82);
    float seamEnd = (1.0 - smoothstep(0.0, stW, abs(endN - 0.8))) * step(abs(cn), 0.8);
    float stitch = max(seamSide * mix(0.45, dSide, dashFade), seamEnd * mix(0.45, dEnd, dashFade));
    // stitches are sewn in just behind the travelling end
    float sewn = 1.0 - smoothstep(uHead - 0.9, uHead - 0.25, l);
    // tone-on-tone: the stitch is the cloth's own colour, a few shades down
    vec3 thread = base * vec3(0.78, 0.75, 0.72) * (0.94 + 0.12 * weave);
    base = mix(base, thread, stitch * 0.55 * sewn * mix(0.55, 1.0, front));
    // the hem rim: the turned edge at each cut end catches a little light
    base *= 1.0 + 0.08 * smoothstep(0.95, 0.99, endN) * step(abs(cn), 0.94);

    // a faint pearly thin-film tint: pink where the cloth faces the light, blue as it tilts away,
    // strongest at grazing angles (fold crests, twists, the roll), barely there on the flat
    vec3 Hh = normalize(Ld + vec3(0.0, 0.0, 1.0));
    float ndh = clamp(dot(n, Hh), 0.0, 1.0);
    float graz = pow(1.0 - clamp(n.z, 0.0, 1.0), 1.2);
    graz = max(graz, 0.35 * rh * step(xh, 1.0) * (1.0 - cylH));
    float phase = clamp(0.5 + 2.2 * (n.x * 0.6 - n.y * 0.4) + 0.8 * (ndh - 0.9), 0.0, 1.0);
    vec3 pink = vec3(1.0, 0.8, 0.9), blue = vec3(0.74, 0.85, 1.0);
    vec3 pearl = mix(mix(pink, blue, phase), blue, clamp(graz * 1.6, 0.0, 0.7));
    float light = (0.58 + 0.56 * diff) * rollLum;
    vec3 lit = base * light * (1.0 + (pearl - 1.0) * 0.14 * smoothstep(0.45, 1.0, diff));
    lit += (pearl - 0.82) * 0.16 * clamp(graz * 2.5, 0.0, 1.0) * rollLum;
    // broad highlights on the fold crests
    lit += vec3(1.0, 0.98, 0.96) * spec * 0.09;
    lit *= 1.0 - 0.1 * pow(abs(cn), 6.0);
    // one shadow model, warm grey: the strip darkens where a roll is about to lie on it, and
    // under any piece above it, soft, thrown away from the light and darkest at the contact
    vec3 warm = vec3(0.86, 0.93, 1.0);
    float tailOn = step(-0.1, uTail);
    float rs = 0.2 * smoothstep(0.9, 1.05, xh) * (1.0 - smoothstep(1.05, 1.7, xh));
    rs += 0.2 * smoothstep(0.9, 1.05, xt) * (1.0 - smoothstep(1.05, 1.7, xt)) * tailOn;
    float sdo = upper + dot(normalize(pw - qU + 1e-6), normalize(Ld.xy)) * uW * 0.45;
    float shade = 0.45 * exp(-max(sdo, 0.0) * 22.0) + 0.25 * exp(-max(upper, 0.0) * 110.0);
    shade = min(shade * step(upper, 1e8) + rs, 0.62);
    lit *= vec3(1.0) - shade * warm;
    // a soft shoulder, so the brightest cloth never clips to flat white
    lit = mix(lit, 0.8 + (1.0 - exp(-max(lit - 0.8, 0.0) / 0.17)) * 0.17, step(0.8, lit));
    // fine grain on the cloth only; the field stays true black
    lit += (hash(frag + fract(uTime) * 91.7) - 0.5) * 0.022;
    col = mix(col, lit, cover);
    // the anti-aliased rim of a piece above
    float upperCover = 1.0 - smoothstep(-aa, aa, upper);
    col = mix(col, cloth * 0.8, upperCover * cover);
  }

  // the thread: a loose white strand that runs over the word, with a faint shadow on the cloth
  if (uThrRange.y > uThrRange.x && pw.x > uThrBox.x && pw.y > uThrBox.y && pw.x < uThrBox.z && pw.y < uThrBox.w){
    float tw = max(0.0034, 0.55 / uScale);
    float td = 1e9, sh = 1e9, tc = 0.0;
    vec2 so = vec2(0.009, -0.012);
    for (int k = 0; k < 12; k++){
      vec4 cb = uThrChunk[k];
      if (pw.x < cb.x || pw.y < cb.y || pw.x > cb.z || pw.y > cb.w) continue;
      for (int i = k * 8; i < k * 8 + 8; i++){
      vec4 s = uThr[i];
      vec2 ba = s.zw - s.xy;
      float bb = dot(ba, ba);
      float h = clamp(dot(pw - s.xy, ba) / bb, 0.0, 1.0);
      vec2 q = s.xy + ba * h;
      float sf = (float(i) + h) / float(uThrN);
      float clip = max(uThrRange.x - sf, sf - uThrRange.y) * uThrRange.z;
      float d = max(length(pw - q) - tw, clip);
      if (d < td){ td = d; tc = dot(pw - q, vec2(-ba.y, ba.x)) / sqrt(bb) / tw; }
      float h2 = clamp(dot(pw - so - s.xy, ba) / bb, 0.0, 1.0);
      float sf2 = (float(i) + h2) / float(uThrN);
      float clip2 = max(uThrRange.x - sf2, sf2 - uThrRange.y) * uThrRange.z;
      sh = min(sh, max(length(pw - so - s.xy - ba * h2) - tw * 1.6, clip2));
      }
    }
    float shA = (1.0 - smoothstep(-aa * 2.0, aa * 3.0, sh)) * 0.45;
    col *= 1.0 - shA * step(0.02, col.r);
    float tA = 1.0 - smoothstep(-aa * 0.7, aa * 0.7, td);
    vec3 tCol = vec3(0.97, 0.96, 0.94) * (0.8 + 0.2 * sqrt(max(0.0, 1.0 - tc * tc)));
    col = mix(col, tCol, tA);
  }

  // the needle at the thread's leading end: a tapered steel shaft with one sharp line of light
  if (uNeedleA > 0.001){
    float across, along;
    float nd = sdNeedle(pw, across, along);
    if (nd < aa * 2.0){
      float nA = (1.0 - smoothstep(-aa * 0.7, aa * 0.7, nd)) * uNeedleA;
      float c = clamp(across, -1.0, 1.0);
      float lum = 0.34 + 0.42 * sqrt(1.0 - c * c) + 0.55 * exp(-pow((c + 0.38) / 0.16, 2.0));
      // the eye: a slot near the blunt end
      float eye = (1.0 - smoothstep(0.0, 0.05, abs(along - 0.1) - 0.04)) * (1.0 - smoothstep(0.25, 0.45, abs(c)));
      vec3 steel = vec3(0.8, 0.82, 0.86) * lum;
      // only drawn where the shaft is wide enough on screen to hold it
      steel = mix(steel, col, eye * smoothstep(3.0, 6.0, 0.021 * uScale));
      col = mix(col, steel, nA);
    }
  }

  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`

/** The thread, swayed a little by time, resampled into 96 evenly spaced segments. */
const THREAD_SEGS = 96
function threadAt(time: number) {
  const ctrl = THREAD.map(([x, y], i): Pt => {
    // the loose ends sway the most
    const k = i === 0 || i === THREAD.length - 1 ? 1.6 : 1
    return [x + 0.006 * k * Math.sin(time * 0.8 + i * 1.3), y + 0.014 * k * Math.sin(time * 0.9 + i * 0.7)]
  })
  const dense = catmull(ctrl, 16)
  const cum = [0]
  for (let i = 1; i < dense.length; i++)
    cum.push(cum[i - 1] + Math.hypot(dense[i][0] - dense[i - 1][0], dense[i][1] - dense[i - 1][1]))
  const total = cum[cum.length - 1]
  // the point at fraction s of the thread's length
  const point = (s: number): Pt => {
    const target = Math.min(1, Math.max(0, s)) * total
    let i = 1
    while (i < dense.length - 1 && cum[i] < target) i++
    const t = (target - cum[i - 1]) / Math.max(1e-9, cum[i] - cum[i - 1])
    return [dense[i - 1][0] + (dense[i][0] - dense[i - 1][0]) * t, dense[i - 1][1] + (dense[i][1] - dense[i - 1][1]) * t]
  }
  const seg = new Float32Array(THREAD_SEGS * 4)
  const chunks = new Float32Array(48).fill(0)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  let prev = point(0)
  for (let i = 0; i < THREAD_SEGS; i++) {
    const next = point((i + 1) / THREAD_SEGS)
    seg.set([prev[0], prev[1], next[0], next[1]], i * 4)
    const k = (i >> 3) * 4
    if (i % 8 === 0) chunks.set([1e9, 1e9, -1e9, -1e9], k)
    chunks[k] = Math.min(chunks[k], prev[0] - 0.03, next[0] - 0.03)
    chunks[k + 1] = Math.min(chunks[k + 1], prev[1] - 0.03, next[1] - 0.03)
    chunks[k + 2] = Math.max(chunks[k + 2], prev[0] + 0.03, next[0] + 0.03)
    chunks[k + 3] = Math.max(chunks[k + 3], prev[1] + 0.03, next[1] + 0.03)
    x0 = Math.min(x0, next[0]); x1 = Math.max(x1, next[0]); y0 = Math.min(y0, next[1]); y1 = Math.max(y1, next[1])
    prev = next
  }
  // the point and direction at fraction s
  const at = (s: number): [number, number, number, number] => {
    const a = point(Math.min(s, 0.995)), b = point(Math.min(s, 0.995) + 0.005)
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const q = point(s)
    return [q[0], q[1], (b[0] - a[0]) / l, (b[1] - a[1]) / l]
  }
  return { seg, chunks, n: THREAD_SEGS, total, at, box: [x0 - 0.05, y0 - 0.05, x1 + 0.05, y1 + 0.05] }
}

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
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, ribbon.n, 3, 0, gl.RGBA, gl.FLOAT, ribbon.data)

    const U = (n: string) => gl.getUniformLocation(prog, n)
    const uT = U("uT"), uRes = U("uRes"), uCen = U("uCen")
    const uScale = U("uScale"), uTime = U("uTime"), uHead = U("uHead"), uTail = U("uTail"), uW = U("uW")
    const uThr = U("uThr"), uThrChunk = U("uThrChunk"), uThrN = U("uThrN"), uThrBox = U("uThrBox"), uThrRange = U("uThrRange")
    const uNeedle = U("uNeedle"), uNeedleA = U("uNeedleA")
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
      // as sharp as the screen allows, up to 2 megapixels, so the weave and stitches stay crisp
      const dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2.0e6 / (cssW * cssH))))
      canvas.width = Math.round(cssW * dpr)
      canvas.height = Math.round(cssH * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
      // the word fills 80% of the width, never more than 46% of the height
      scale = Math.min((canvas.width * 0.8) / ribbon.w, (canvas.height * 0.46) / ribbon.h)
    }

    // the strip's centre point and direction at length L (zeros when L lies in a gap)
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

    const draw = (time: number, head: number, tail: number) => {
      const headL = -0.2 + (ribbon.total + 0.4) * head
      const tailL = -0.2 + (ribbon.total + 0.4) * tail
      gl.uniform4fv(uHeadPT, pointAt(headL))
      gl.uniform4fv(uTailPT, pointAt(tailL))
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uScale, scale)
      gl.uniform1f(uTime, time)
      gl.uniform1f(uHead, headL)
      gl.uniform1f(uTail, tailL)
      gl.uniform1f(uW, HALF_W)
      // the needle leads the thread a little ahead of the strip and waits at its end
      const thr = threadAt(time)
      const sH = clamp01(head * 1.04)
      const sT = clamp01(tail * 1.04)
      gl.uniform4fv(uThr, thr.seg)
      gl.uniform1i(uThrN, thr.n)
      gl.uniform4fv(uThrChunk, thr.chunks)
      gl.uniform4fv(uThrBox, thr.box)
      gl.uniform3f(uThrRange, sT, sH, thr.total)
      const [nx, ny, dx, dy] = thr.at(sH)
      gl.uniform4f(uNeedle, nx - dx * 0.012, ny - dy * 0.012, dx, dy)
      gl.uniform1f(uNeedleA, smoother(clamp01((sH - sT) / 0.04)))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const setCount = (pct: number, alpha = 1) => {
      if (barRef.current) barRef.current.style.opacity = String(alpha)
      if (pct === lastPct) return
      lastPct = pct
      if (countRef.current) countRef.current.textContent = String(pct).padStart(3, "0")
      barRef.current?.setAttribute("aria-valuenow", String(pct))
    }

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
      draw(now / 1000, f.head, f.tail)
      setCount(f.pct, f.alpha)
      if (f.done && !completed) {
        completed = true
        onCompleteRef.current?.()
      }
    }

    const still = () => {
      if (time === undefined) {
        draw(2.0, 1, 0)
        setCount(100)
      } else {
        const f = frameAt(time, loop)
        draw(time + 1.0, f.head, f.tail)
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
        background: "#000",
        color: "#efe7da",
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
            color: "#efe7da",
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
          color: "rgba(239,231,218,0.6)",
          whiteSpace: "nowrap",
        }}
      >
        <span ref={countRef}>000</span>
      </div>
    </div>
  )
}
