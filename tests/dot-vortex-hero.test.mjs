// Install safety, lens maths and route checks for components/dot-vortex-hero.
// Run: node tests/dot-vortex-hero.test.mjs
//
// What breaks silently here: a root whose height collapses once installed, a CSS rule that leaks out of
// .dvh-, a route that stops matching the reference timing, a pupil remap that folds back on itself (dots
// cross and the lens tears), a lattice pitch that isn't a whole device pixel (the headline shimmers), and
// copy or alt text that names the reference.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "dot-vortex-hero"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/dot-vortex-hero"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo gives the stage a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /style=\{\{ height, minHeight: 320 \}\}/, "the root takes the height prop")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context|Effect|LayoutEffect)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
assert.match(src, /cancelAnimationFrame\(raf\)/, "the loop is cancelled on unmount")
assert.match(src, /ro\.disconnect\(\)/, "the ResizeObserver is released")
assert.match(src, /io\.disconnect\(\)/, "the IntersectionObserver is released")
assert.match(src, /removeEventListener\("visibilitychange"/, "the visibility listener is removed")
assert.match(src, /removeEventListener\("pointermove"/, "pointer listeners are removed")
assert.match(src, /<canvas ref=\{canvasRef\} className="dvh-canvas" aria-hidden="true" \/>/, "the dot field is decoration for assistive tech")
assert.match(src, /<h1 className="dvh-vh">\{lines\.join\(" "\)\}<\/h1>/, "the headline the dots spell is real text")
assert.match(src, /Math\.min\(window\.devicePixelRatio \|\| 1, 2\)/, "device pixel ratio is capped at 2")
assert.match(src, /maxWidth: "none"/, "prop images escape Preflight's max-width")

const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0])
assert.deepEqual(urls, ["https://kedhar-components.pages.dev/dot-vortex-hero/"], "only the site folder for the props")
for (const n of ["computer", "handheld", "box", "cartridge"]) {
  assert.ok(src.includes('SITE + "' + n + '.webp"'), n + " prop is referenced")
  assert.ok(statSync(new URL("../dev/public/dot-vortex-hero/" + n + ".webp", import.meta.url)).size > 2000, n + " prop exists in dev/public")
}
assert.doesNotMatch(demo, /https?:\/\//, "the demo is self-contained")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("].join", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
let rules = 0
for (const m of css.matchAll(/"([^"{]+)\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@")) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".dvh-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 15, "the scope check saw real rules, saw " + rules)
assert.match(css, /@media \(prefers-reduced-motion: reduce\)/, "CSS honours reduced motion")

// ---- copy -------------------------------------------------------------------
const all = (src + demo + readme).toLowerCase()
for (const bad of ["alt.shift", "altshift", "alt shift", "framer", "morphin"]) assert.ok(!all.includes(bad), "no reference identifiers: " + bad)

// ---- lens maths and the route ----------------------------------------------
const h = await liftRegion(src, "helpers")

// The route was measured from the reference at 70 ms: the lens appears at 0.35 s, rests on the
// centre of the headline from 0.84 s to 1.33 s, and is gone off the text by about 4.5 s.
assert.equal(h.ROUTE[0][0], 0)
for (let i = 1; i < h.ROUTE.length; i++) assert.ok(h.ROUTE[i][0] > h.ROUTE[i - 1][0], "route times increase")
assert.ok(Math.abs(h.ROUTE_LENGTH - 5.5) < 1e-9, "route spans the 5.5 s reference")
const rest = h.routeAt(1.1)
assert.ok(Math.abs(rest.x - 0.488) < 0.01 && Math.abs(rest.y - 0.459) < 0.01, "rests mid-headline at 1.1 s")
for (const t of [0, 0.35, 2.03, 3.5, 5.5]) {
  const p = h.routeAt(t)
  assert.ok(p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1, "route stays on stage at " + t)
}

// The pupil remap never folds: larger q always lands further out, for every weight.
for (const hole of [0.4, 0.4 * 1.55]) {
  for (const w of [0, 0.25, 0.5, 0.75, 1]) {
    let prev = -1
    for (let q = 0; q <= 1.0001; q += 0.01) {
      const r = h.pushOut(q, hole, w)
      assert.ok(r >= prev - 1e-9, "pushOut monotonic at hole " + hole + " w " + w + " q " + q.toFixed(2))
      prev = r
    }
  }
}
assert.ok(Math.abs(h.pushOut(0, 0.4, 1) - 0.4) < 1e-9, "the centre opens to the pupil")
assert.ok(Math.abs(h.pushOut(1, 0.4, 0) - 1) < 1e-9, "the rim stays put")
assert.equal(h.lensWeight(1), 0)
assert.equal(h.lensWeight(0), 1)
assert.equal(h.lensTone(0.5), 1)
assert.equal(h.lensTone(1), 0)

// Faster lens: longer along travel, thinner across, never inverted.
const still = h.lensAxes(0, 100)
const fast = h.lensAxes(5000, 100)
assert.equal(still.a, 100)
assert.equal(still.b, 100)
assert.ok(fast.a > fast.b && fast.a <= 160 && fast.b >= 80, "stretch is bounded")

// Lattice pitch is a whole number of device pixels.
for (const dpr of [1, 1.25, 1.5, 2]) {
  for (const css of [4.5, 6.4, 8, 9]) {
    const p = h.snapPitch(css, dpr)
    assert.ok(Math.abs(p * dpr - Math.round(p * dpr)) < 1e-9, "whole device pixels at dpr " + dpr)
  }
}
assert.ok(h.fitFont(600, 1440, 0.7, 558, 4, 0.92) > 100, "headline is large on desktop")

console.log("dot-vortex-hero: ok")
