// Install-safety and engine check for components/dither-resolve-upload.
// Run: node tests/dither-resolve-upload.test.mjs
//
// First half: source assertions for the rules that only fail once the file is
// installed somewhere else, plus the 21st preview fit. Second half: lifts the
// "// #region engine" block out of the component and runs it, so the dither
// thresholds, the pass schedule, the simulated upload and the demo beats stay
// in order.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "dither-resolve-upload"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "root height defaults to a definite length")
assert.ok(src.includes("height,\n    width: \"100%\""), "root gets the height prop and width:100%")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full: percentage heights collapse once installed")
// 21st's preview frame is ~674x420: a taller demo gets scrollbars.
const dh = demo.match(/height=\{(\d+)\}/)
assert.ok(dh && +dh[1] >= 400 && +dh[1] <= 440, "demo height fits 21st's preview (400-440 px)")
assert.match(demo, /from "@\/components\/ui\/dither-resolve-upload"/, "demo imports the installed path")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")
assert.ok(Buffer.byteLength(demo) < 200 * 1024, "demo under 200 kB")

const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
const deps = { ...pkg.dependencies, ...pkg.devDependencies }
for (const i of imports) assert.ok(i === "react" || deps[i], "undeclared import " + i)
assert.deepEqual(imports, ["react"], "the component needs nothing but react")

// Own palette, set on the root; never the host's text colour.
assert.ok(src.includes('"--dru-ink": INK,') && src.includes('"--color-foreground": INK,'), "root sets its own palette")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle/, "never inherit host colours")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("].join", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".dru-"), "unscoped selector " + part)
}
assert.match(css, /\.dru-root img\{max-width:none\}/, "images override Preflight's max-width")
assert.match(css, /container-type:size/, "root is the size container")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "stops work off screen")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--dru-"), "only its own variables: " + v)

// Never enlarge with transform: scale above 1 (rasterises blurry).
for (const m of css.matchAll(/scale\(([\d.]+)\)/g)) assert.ok(+m[1] <= 1, "no scale above 1: " + m[0])
// The card keeps clear of 21st's preview controls: max(400px, 100cqw - 272px).
assert.match(css, /max\(400px,calc\(100cqw - 272px\)\)/, "card width keeps out of the corner controls")

// A working control, not a showcase.
assert.match(src, /type="file"/, "real file input")
assert.match(src, /onDrop=\{onDrop\}/, "real drop handler")
assert.match(src, /e\.key === "Enter" \|\| e\.key === " "/, "keyboard opens the picker")
assert.match(src, /aria-live="polite"/, "progress is announced")
assert.match(src, /signal: ac\.signal/, "onUpload gets an abort signal")
assert.match(src, /file\.size > maxBytes/, "size limit enforced")
assert.match(src, /e\.isTrusted\) stopAuto\(\)/, "real input stops the autoplay")
// React must not own text the frame loop writes.
assert.match(src, /<span ref=\{rateRef\} className="dru-rate" \/>/, "rate text is loop-owned")
assert.match(src, /<p ref=\{lineRef\} className="dru-line" key="progress" \/>/, "progress line is loop-owned")

// Original copy: nothing lifted from the reference clip.
const REFERENCE = [/drop an image to upload/i, /drop to upload/i, /heic/i, /25 MB/, /studio-shoot/i, /inspora/i, /chowdhury/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "reference copy: " + re)

// --- engine -----------------------------------------------------------------
const region = src.match(/\/\/ #region engine\n([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "engine region present")
const js = stripTypeScriptTypes(region[1]).replace(/export /g, "")
const E = new Function(js + "\nreturn { BAYER4, bayer, PASSES, sweepAt, quantise, falloff, easeOut, easeInOut, simulated, REVEAL_S, REMOVE_S, REMOVE_SWEEP, LOOP }")()

// Bayer: a permutation of 0..15, thresholds strictly inside (0,1), all distinct over a 4x4 tile.
assert.deepEqual([...E.BAYER4].sort((a, b) => a - b), [...Array(16).keys()], "Bayer matrix is a permutation")
const th = new Set()
for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const t = E.bayer(x, y); assert.ok(t > 0 && t < 1); th.add(t) }
assert.equal(th.size, 16, "16 distinct thresholds")
assert.equal(E.bayer(5, 9), E.bayer(1, 1), "thresholds tile every 4 cells")

// Passes get strictly finer and end in colour.
for (let i = 1; i < E.PASSES.length; i++) assert.ok(E.PASSES[i].cols > E.PASSES[i - 1].cols, "each pass is finer")
assert.equal(E.PASSES[0].mode, "bit", "first print is 1-bit")
assert.equal(E.PASSES.at(-1).mode, "colour", "last print is colour")

// Sweeps: start on the first print, end on the photo, never step backwards.
assert.deepEqual(E.sweepAt(0), { below: 0, above: 1, y: 0 })
assert.deepEqual(E.sweepAt(1), { below: E.PASSES.length, above: E.PASSES.length, y: 1 })
let prev = -1
for (let p = 0; p <= 1.0001; p += 0.001) {
  const s = E.sweepAt(p)
  const pos = s.below + s.y
  assert.ok(pos >= prev - 1e-9, "sweep never steps back at " + p)
  assert.ok(s.y >= 0 && s.y <= 1)
  prev = pos
}

// Quantise: in range, on the level grid, mean-preserving over a full tile.
for (const levels of [2, 3, 4, 6]) for (const v of [0, 0.13, 0.5, 0.77, 1]) {
  let sum = 0
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    const q = E.quantise(v, levels, E.bayer(x, y))
    assert.ok(q >= 0 && q <= 1)
    assert.ok(Math.abs(q * (levels - 1) - Math.round(q * (levels - 1))) < 1e-9, "on the level grid")
    sum += q
  }
  assert.ok(Math.abs(sum / 16 - v) <= 0.5 / (levels - 1) / 2 + 0.07, "dither keeps the tone of " + v + " at " + levels + " levels")
}

// Field falls off from 1 at the pointer.
assert.equal(E.falloff(0, 100), 1)
assert.ok(E.falloff(50, 100) > E.falloff(100, 100) && E.falloff(100, 100) < 0.15)

// Simulated upload: 0 -> 1, monotonic, and every sweep takes a fair share of the time (no stalled first pass).
assert.equal(E.simulated(0), 0)
assert.equal(E.simulated(1), 1)
let last = 0
const crossing = []
for (let i = 0; i <= 2000; i++) {
  const u = i / 2000
  const p = E.simulated(u)
  assert.ok(p >= last - 1e-12, "simulated progress is monotonic at " + u)
  for (let k = 1; k <= 4; k++) if (crossing[k] === undefined && p >= k / 4) crossing[k] = u
  last = p
}
crossing[0] = 0
for (let k = 1; k <= 4; k++) {
  const share = crossing[k] - crossing[k - 1]
  assert.ok(share > 0.18 && share < 0.34, "sweep " + k + " takes " + share.toFixed(2) + " of the upload")
}

// Demo beats: in order, the upload finishes before the cursor heads for the remove button,
// and the remove finishes before the loop restarts.
const L = E.LOOP
assert.ok(L.enter[0] < L.enter[1] && L.enter[1] <= L.hover[0] && L.hover[1] <= L.drop, "enter, hover, drop")
assert.ok(L.drop + E.REVEAL_S + L.upload + 0.25 <= L.toRemove[0], "done before the cursor moves to remove")
assert.ok(L.toRemove[1] < L.click, "cursor arrives before it clicks")
assert.ok(L.click + E.REMOVE_S + 0.3 <= L.length, "remove finishes and the dropzone settles before the loop restarts")
assert.ok(L.exit[1] <= L.length, "cursor is out before the loop restarts")
assert.ok(E.REMOVE_SWEEP > 0.3 && E.REMOVE_SWEEP < 0.8)

console.log("dither-resolve-upload: ok")
