// Install-safety, timeline and helper checks for glimmer-pool-preloader.
// Run: node tests/glimmer-pool-preloader.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/glimmer-pool-preloader/", import.meta.url)
const src = readFileSync(new URL("glimmer-pool-preloader.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three", "three/examples/jsm/postprocessing/UnrealBloomPass.js"], "only react, three and the bloom pass")
assert.ok(pkg.dependencies?.three, "three is declared in the root package.json")
assert.doesNotMatch(src, /three\/webgpu|three\/tsl|tweakpane|OrbitControls/, "WebGL only: no WebGPU, no debug panel, no orbit controls")
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /https?:\/\//, "no external assets or links")
assert.doesNotMatch(src, /codepen|levron|soju/i, "no reference identifiers")
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("if (o.still) stillFrame()"), "reduced motion draws one composed still frame")
assert.ok(src.includes('role="progressbar"'), "reports progress to assistive tech")
assert.ok(src.includes('setAttribute("aria-valuenow"'), "the progressbar carries its live value")
assert.ok(src.includes("onCompleteRef.current"), "calls onComplete through a ref")
assert.doesNotMatch(src, /\}, \[[^\]]*\bonComplete\b[^\]]*\]\)/, "effects must not depend on onComplete identity")
assert.ok(src.includes("cancelAnimationFrame(raf)"), "the frame loop is torn down")
assert.ok(src.includes("ro.disconnect()"), "the resize observer is torn down")
assert.ok(src.includes("gl.forceContextLoss()"), "the GL context is released")
assert.ok(src.includes('document.createElement("canvas")') && src.includes("canvas.remove()"), "a fresh canvas per mount (StrictMode remounts)")
assert.ok(src.includes("loop = true"), "loops by default")
assert.ok(src.includes('toggleAttribute("inert"'), "the page under it is inert until revealed")
assert.match(src, /\.gpp-canvas \{[^}]*max-width: none/, "the canvas overrides Preflight's max-width")
assert.match(src, /\.gpp-root \{[^}]*width: 100%/, "the root fills a centring host instead of shrinking to 0px")

// The 21st CLI hangs on generics ahead of the first JSX close tag.
const head = src.slice(0, src.indexOf("</"))
assert.equal(head.match(/use(State|Ref|Memo|Callback)<|Partial<|Record<|Array<|Map<|ReturnType<|React\.[A-Za-z]+<|\[K in /g), null, "no generics before the JSX")

// Scoped CSS
const css = src.match(/const GP_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".gpp-")), `unscoped selector: ${sel}`)
}

// Demo: the component alone, at a px height, looping
assert.match(demo, /<GlimmerPoolPreloader height=\{720\} \/>/, "demo is the component alone at 720px")
assert.match(demo, /from "@\/components\/ui\/glimmer-pool-preloader"/)

// ---- 2. Timeline -----------------------------------------------------------
for (const p of ["dark", "load", "gather", "focus", "hold", "burst", "rest"]) assert.ok(src.includes(`setPhase("${p}")`) || src.includes(`ph === "${p}"`), `phase ${p}`)
assert.ok(src.includes("toGather()") && src.includes("toBurst()"), "gather and burst transitions exist")
// the focus pull is the reveal: focus eases from off the word onto it
assert.match(src, /uFocus\.value = focusOnWord \+ 6 \* S \* \(1 - k\)/, "rack focus onto the word")
// the burst starts each spark at full brightness (no pop down)
assert.match(src, /age\[i\] = 0\.06\s*\n\s*life\[i\] = 0\.\d+ \+ Math\.random\(\)/, "burst sparks get a fresh life")
// the first spark is the fountain's white-hot heart, kept from ignition to the gather
assert.ok(src.includes("let core = false") && src.includes("coreCol.toArray"), "the ignition bead persists as the fountain's core")
// the count lives only in the mirror scene
assert.ok(src.includes("mirror.add(countMesh)") && !src.includes("scene.add(countMesh)"), "count is lit only in the floor's reflection")

// ---- 3. Helpers, executed --------------------------------------------------
const start = src.indexOf("// #region helpers")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "helpers region markers missing")
const js = stripTypeScriptTypes(src.slice(start, end))
const h = await import("data:text/javascript," + encodeURIComponent(js))

assert.equal(h.gpSmooth(-1), 0)
assert.equal(h.gpSmooth(2), 1)
assert.equal(h.gpSmooth(0.5), 0.5)
assert.equal(h.gpEaseInOut(0), 0)
assert.equal(h.gpEaseInOut(1), 1)

// simulated load: starts at 0, ends at exactly 100, never exceeds it, and rises overall
assert.equal(h.gpSimulated(0, 4.6), 0)
assert.equal(Math.round(h.gpSimulated(4.6, 4.6)), 100)
let prev = -1
for (let t = 0; t <= 5; t += 0.05) {
  const v = h.gpSimulated(t, 4.6)
  assert.ok(v >= 0 && v <= 100, `in range at ${t}`)
  if (t > 0.5) assert.ok(v > prev - 2, `no visible step back at ${t}`)
  prev = v
}

// counter formatting
assert.equal(h.gpCount(7.4), "007")
assert.equal(h.gpCount(100), "100")
assert.equal(h.gpCount(140), "100")
assert.equal(h.gpCount(-3), "000")

// camera fit: the word fills the asked share of the frame at any aspect
for (const aspect of [16 / 9, 1, 390 / 844]) {
  const d = h.gpFitDistance(7.2, aspect, 24, 0.6)
  const visW = 2 * d * Math.tan((24 * Math.PI) / 360) * aspect
  assert.ok(Math.abs(7.2 / visW - 0.6) < 1e-9, `fit at aspect ${aspect}`)
}
// portrait frames sit farther away, so the scene scales up — but within bounds
assert.equal(h.gpSceneScale(10, 15), 1)
assert.ok(h.gpSceneScale(60, 15) > 1.5 && h.gpSceneScale(500, 15) <= Math.pow(3.4, 0.72) + 1e-9)

// glyph sampling: only lit pixels, normalised, near the asked count
const w = 200, hh = 80
const mask = new Uint8ClampedArray(w * hh * 4)
for (let y = 20; y < 60; y++) for (let x = 40; x < 160; x++) mask[(y * w + x) * 4 + 3] = 255
const filled = 40 * 120
const pts = h.gpSample(mask, w, hh, h.gpStepFor(filled, 600), 7)
const n = pts.length / 2
assert.ok(n > 400 && n < 800, `about 600 points, got ${n}`)
for (let k = 0; k < pts.length; k += 2) {
  const x = pts[k] * w, y = pts[k + 1] * hh
  assert.ok(x >= 39 && x <= 160 && y >= 19 && y <= 60, "points stay on the ink")
}
// deterministic for a seed
assert.deepEqual(h.gpSample(mask, w, hh, 6, 3), h.gpSample(mask, w, hh, 6, 3))

console.log("glimmer-pool-preloader: all checks passed")
