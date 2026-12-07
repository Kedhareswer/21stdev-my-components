// Install-safety, copy and choreography checks for wander-object-canvas.
// Run: node tests/wander-object-canvas.test.mjs

import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/wander-object-canvas/", import.meta.url)
const src = readFileSync(new URL("wander-object-canvas.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
const pub = new URL("../dev/public/wander-object-canvas/", import.meta.url)

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))]
assert.deepEqual(urls.sort(), [
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap",
  "https://kedhar-components.pages.dev/wander-object-canvas/",
].sort(), "only the font and the image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.woc-root \{[^}]*width: 100%[^}]*box-sizing: border-box/, "the root fills its host and counts its own padding")
assert.match(src, /\.woc-img \{[^}]*max-width: none/, "images override Preflight's max-width (css)")
assert.ok(src.includes('maxWidth: "none"'), "images override Preflight's max-width (inline)")
assert.ok(src.includes("style={{ height, backgroundColor: FIELD, color: INK }}"), "fixed palette on the root, never inherited")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle\([^)]*\)\.color/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("data-audit-noscroll"), "the field pans inside itself, never its host")
for (const ev of ["pointerdown", "pointermove", "pointerup", "pointercancel", "pointerleave", "wheel", "keydown", "scroll"]) {
  assert.ok(src.includes('removeEventListener("' + ev + '"'), "listener torn down: " + ev)
}
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()"), "loop and observer torn down")
assert.ok(src.includes('addEventListener("wheel", onWheel, { passive: false })'), "wheel can be claimed while the field can still pan")
assert.match(src, /if \(!canPan\(dx, dy\)\) return\s+e\.preventDefault\(\)/, "at an edge the wheel goes back to the page")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")
assert.doesNotMatch(src, /scale\(/, "no scaled pixels: tile sizes are laid out, not transformed")
assert.doesNotMatch(src, /visibility\s*[:=]|style\.display/, "no visibility or display swaps")
assert.doesNotMatch(src, /animation:|@keyframes/, "no CSS animations fighting the JS-driven transforms (rule E)")

const css = src.match(/const WOC_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/gm)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".woc-")), `unscoped selector: ${sel}`)
}
// 21st's preview frame: keep text out of the top-left toolbar (120x44) and the bottom-right Preview button
assert.match(css, /max-height: 520px\) \{\s*\.woc-head \{[^}]*padding-top: 50px/, "short frames clear the top-left toolbar")
assert.match(css, /\.woc-head \{[^}]*justify-content: space-between/, "the controls and CTA sit top right")
assert.doesNotMatch(css, /\.woc-foot \{[^}]*justify-content: (flex-end|space-between)/, "the footer stays bottom left")

// ---- 2. Copy: about Kedhareswer, one CTA, one control -----------------------
assert.equal((src.match(/className="woc-cta"/g) || []).length, 1, "exactly one CTA")
assert.equal((src.match(/className="woc-toggle"/g) || []).length, 1, "exactly one control")
assert.ok(src.includes("Kedhareswer"), "copy is about Kedhareswer")
for (const re of [/instagram/i, /design-?shop/i, /kopp/i, /designbyshiv/i, /\bslop\b/i, /lowers? the sales guard/i, /wander vs scan/i]) {
  assert.doesNotMatch(src + demo, re, `lifted reference copy or identifier: ${re}`)
}
assert.match(tsconfig, /"@\/components\/ui\/wander-object-canvas"/, "tsconfig path registered")
assert.match(demo, /@\/components\/ui\/wander-object-canvas/, "demo imports the install path")

// ---- 3. Assets: 14 distinct images, all present, none shown above its natural size
const objs = [...src.matchAll(/\{ name: "([^"]+)", image: "([^"]+)", w: (\d+), h: (\d+)/g)].map((m) => ({ name: m[1], image: m[2], w: +m[3], h: +m[4] }))
assert.equal(objs.length, 14, "fourteen objects")
assert.equal(new Set(objs.map((o) => o.image)).size, 14, "no duplicate pictures")
const files = readdirSync(pub)
for (const o of objs) {
  assert.ok(files.includes(o.image), "image present in dev/public: " + o.image)
  const b = readFileSync(new URL(o.image, pub))
  // RIFF....WEBPVP8X, canvas size at bytes 24..29 (24-bit, minus one)
  assert.equal(b.toString("ascii", 8, 12), "WEBP", o.image + " is a webp")
  assert.equal(b.toString("ascii", 12, 16), "VP8X", o.image + " carries alpha (extended webp)")
  const w = 1 + b.readUIntLE(24, 3), h = 1 + b.readUIntLE(27, 3)
  assert.deepEqual([w, h], [o.w, o.h], o.image + " size matches the data")
}

// ---- 4. Choreography -------------------------------------------------------
const start = src.indexOf("// #region choreography")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "choreography region markers missing")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
assert.ok(Math.max(...objs.map((o) => o.w)) <= h.WOC_REF, "the widest picture fits the reference width")

const overlap = (a, b, pad = 0) => a.x < b.x + b.w + pad && b.x < a.x + a.w + pad && a.y < b.y + b.h + pad && b.y < a.y + a.h + pad
// field sizes of the audited viewports (frame minus head and foot), plus extremes
const SIZES = [[1440, 700], [1280, 540], [1920, 860], [1024, 600], [390, 600], [674, 250], [320, 380], [2560, 1200]]
for (const [cw, ch] of SIZES) {
  for (const g of [16, 40, 56]) {
    if (g > cw / 8) continue
    const s = h.wocScanLayout(14, cw, ch, g)
    assert.equal(s.rects.length, 14)
    const L = Math.min(...s.rects.map((r) => r.x)), R = Math.max(...s.rects.map((r) => r.x + r.w))
    const T = Math.min(...s.rects.map((r) => r.y)), B = Math.max(...s.rects.map((r) => r.y + r.h))
    assert.ok(L >= g - 0.5 && R <= cw - g + 0.5, `scan grid inside the gutters at ${cw}x${ch}`)
    assert.ok(T >= 0 && B <= ch + 0.5, `scan grid fits the field without scrolling at ${cw}x${ch} (${T.toFixed(0)}..${B.toFixed(0)})`)
    assert.ok(Math.abs(L - (cw - R)) < 1, `scan grid centred at ${cw}x${ch}`)
    for (let i = 0; i < 14; i++) for (let j = i + 1; j < 14; j++) assert.ok(!overlap(s.rects[i], s.rects[j]), `scan tiles ${i},${j} overlap at ${cw}x${ch}`)
    assert.ok(s.rects.every((r) => r.w <= h.WOC_REF), "scan tiles never upscale their pictures")
    // one row per index band, one column per remainder
    assert.ok(s.rects.every((r, i) => Math.abs(r.x - s.rects[i % s.cols].x) < 0.01), "columns line up")
  }
  const w = h.wocWanderLayout(14, cw, ch)
  assert.ok(w.tiles.every((t) => t.w <= h.WOC_REF), "wander tiles never upscale their pictures")
  // at rest the tiles lie apart (depth overlaps happen only while panning)
  for (let i = 0; i < 14; i++) for (let j = i + 1; j < 14; j++) {
    const a = h.wocWanderRect(w.tiles[i], 0, 0, cw, ch), b = h.wocWanderRect(w.tiles[j], 0, 0, cw, ch)
    assert.ok(!overlap(a, b), `wander tiles ${i},${j} overlap at rest at ${cw}x${ch}`)
  }
  // the field really is larger than the frame, so there is somewhere to wander to
  assert.ok(w.limX > 0, `the field is wider than the frame at ${cw}x${ch}`)
  // panning to a limit brings the outermost tile fully into view
  const far = w.tiles.reduce((a, t) => (t.x > a.x ? t : a))
  const r = h.wocWanderRect(far, -w.limX, 0, cw, ch)
  assert.ok(r.x + r.w <= cw + 0.5, `the right-most tile can be reached at ${cw}x${ch}`)
}
// depth: nearer tiles are bigger and move further for the same pan
const wl = h.wocWanderLayout(14, 1440, 700)
for (const a of wl.tiles) for (const b of wl.tiles) if (a.z > b.z) assert.ok(a.w >= b.w, "nearer tiles are larger")
const ra = h.wocWanderRect({ x: 0, y: 0, w: 100, h: 100, z: 1.1 }, 100, 0, 1000, 600)
const rb = h.wocWanderRect({ x: 0, y: 0, w: 100, h: 100, z: 0.8 }, 100, 0, 1000, 600)
assert.ok(ra.x - 450 > rb.x - 450, "parallax: the near tile travels further")

// morph: exact endpoints, monotone between, no overshoot
const A = { x: 10, y: 20, w: 100, h: 140 }, Bt = { x: 300, y: 40, w: 80, h: 118 }
assert.deepEqual(h.wocLerpRect(A, Bt, 0), A)
assert.deepEqual(h.wocLerpRect(A, Bt, 1), Bt)
let prev = -1
for (let k = 0; k <= 200; k++) {
  const e = h.wocEase(k / 200)
  assert.ok(e >= prev - 1e-12 && e >= 0 && e <= 1, "ease is monotone and stays within 0..1")
  prev = e
}
assert.equal(h.wocEase(0), 0)
assert.equal(h.wocEase(1), 1)
assert.ok(h.wocEase(0.1) < 0.01 && h.wocEase(0.9) > 0.99, "eases in and out (never snaps)")
assert.ok(h.WOC_MORPH.dur >= 0.8 && h.WOC_MORPH.dur <= 1.4, "the morph is calm, not snappy")
// ripple: delay grows with distance from the toggle, nearest starts at once
const d = h.wocStagger([300, 40, 900, 120, 40])
assert.equal(Math.min(...d), 0)
assert.ok(Math.abs(Math.max(...d) - h.WOC_MORPH.stagger) < 1e-9)
const order = [300, 40, 900, 120].map((x, i) => [x, d[i]]).sort((a, b) => a[0] - b[0])
for (let i = 1; i < order.length; i++) assert.ok(order[i][1] >= order[i - 1][1], "stagger follows distance")
assert.ok(h.WOC_MORPH.stagger < h.WOC_MORPH.dur / 2, "tiles overlap in time: one ripple, not a queue")

// damping and inertia are frame-rate independent and never overshoot
const damp = (dt, steps) => { let c = 0; for (let k = 0; k < steps; k++) c = h.wocDamp(c, 1, dt, 0.09); return c }
assert.ok(Math.abs(damp(1 / 60, 2) - damp(1 / 30, 1)) < 1e-9, "damping: two 60 Hz steps equal one 30 Hz step")
assert.ok(damp(1 / 144, 1440) <= 1, "damping never overshoots")
const coast = (dt, steps) => { let v = 1000, x = 0; for (let k = 0; k < steps; k++) { x += v * dt; v = h.wocDecay(v, dt) } return v }
assert.ok(Math.abs(coast(1 / 60, 2) - coast(1 / 30, 1)) < 1e-9, "inertia decays the same at any frame rate")
assert.ok(coast(1 / 60, 120) < 5, "a throw settles within about two seconds")
assert.doesNotMatch(src, /\+= \([^)]*\) \* 0\.\d+/, "no per-frame lerp constants")
// rubber band: beyond the edge the field moves a third as far
assert.equal(h.wocRubber(50, 100), 50)
assert.equal(h.wocRubber(130, 100), 110)
assert.equal(h.wocRubber(-130, 100), -110)

console.log("wander-object-canvas: all checks passed")
