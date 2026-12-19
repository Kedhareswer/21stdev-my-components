// Install-safety, shader and timeline checks for stitched-ribbon-preloader.
// Run: node tests/stitched-ribbon-preloader.test.mjs

import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dir = new URL("../components/stitched-ribbon-preloader/", import.meta.url)
const src = readFileSync(new URL("stitched-ribbon-preloader.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")

// 1. The folder ships the component and its demos, nothing else
for (const f of readdirSync(dir).filter((f) => !f.startsWith("demo-scrub")))
  assert.match(f, /^(stitched-ribbon-preloader\.tsx|demo(-compact)?\.tsx|README\.md)$/, `unexpected file ${f}`)

// 2. Install safety
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /https?:\/\//, "no external host: no fonts, images or scripts are fetched")
assert.doesNotMatch(src, /data:image|@import/, "no embedded images, no @import")
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.ok(src.includes('maxWidth: "none"'), "the canvas overrides Preflight's max-width")
assert.ok(src.includes("(prefers-reduced-motion: reduce)"), "honours reduced motion")
assert.ok(src.includes('role="progressbar"') && src.includes("aria-valuenow"), "reports progress to assistive tech")
assert.ok(src.includes('aria-hidden="true"'), "the art is hidden from assistive tech")
assert.ok(src.includes("onCompleteRef.current"), "calls onComplete through a ref")
assert.doesNotMatch(src, /console\.|sessionStorage|localStorage|getComputedStyle/, "no logging, storage or computed colours")
assert.doesNotMatch(src, /text-foreground|bg-foreground|bg-background/, "the palette is fixed on the root")
assert.doesNotMatch(src, /loseContext/, "no loseContext: StrictMode remounts would get a dead context")

// 3. WebGL: real shader work with a fallback
assert.ok(src.includes('getContext("webgl2"'), "renders with WebGL2")
assert.ok(src.includes("setFallback(true)"), "falls back when WebGL2 or the shader is unavailable")
assert.ok(src.includes("precision highp sampler2D"), "the segment texture is read at full precision")
for (const part of ["weave", "seamSide", "seamEnd", "sewn", "rollLum", "height(", "hash(", "breath", "upper"])
  assert.ok(src.includes(part), `shader draws ${part}`)
for (const part of ["twistAt(", "front", "pearl", "sdNeedle(", "uThr[", "uNeedleA", "fold: true"])
  assert.ok(src.includes(part), `the cloth folds, twists and is sewn with a thread and needle: ${part}`)
assert.ok(src.includes("vec3 col = vec3(0.0);") && src.includes('background: "#000"'), "the field is true black, like the cloth photographed on black")
assert.ok(src.includes("dot(dir, uHeadPT.zw) > 0.85"), "the head's straight cut only applies to segments running its way (no wedge at sharp turns)")
assert.ok(src.includes("ResizeObserver") && src.includes("IntersectionObserver"), "resizes and pauses off screen")

// segment budget: every pixel walks the segments of the letters under it, twice
const seg = [...src.matchAll(/catmull\(st\.p, (\d+)\)/g)]
assert.equal(seg.length, 1, "curves are sampled at one fixed density")
assert.ok(src.includes("uniform vec4 uBox[6]") && src.includes("uniform ivec2 uRange[6]"), "per-letter culling boxes")
assert.equal((src.match(/^  \{ x: /gm) || []).length, 6, "six letters, matching the six culling boxes")

// 4. Demos: the component alone, looping, at a px height
for (const [name, d, h] of [["demo", demo, "720px"], ["demo-compact", compact, "420px"]]) {
  assert.ok(d.includes(`<StitchedRibbonPreloader loop height="${h}" />`), `${name} renders the component looping at ${h}`)
  assert.doesNotMatch(d, /<div|<main|<button/, `${name} ships nothing but the component`)
  assert.ok(d.includes('from "@/components/ui/stitched-ribbon-preloader"'), `${name} imports the installed path`)
}

// 5. No reference identifiers, no slop defaults, no collage labels
for (const bad of [/portfolio ?graphic design/i, /kyduyen/i, /behance/i, /pinterest/i, /instrument serif/i, /Client [123]|Project 0[12]/])
  assert.doesNotMatch(src, bad, `reference identifier or collage label in source: ${bad}`)

// 6. Timeline, lifted out and run
const region = src.match(/\/\/ #region timeline([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = region[1].replace(/: number|: boolean/g, "")
const { BEATS, CYCLE, frameAt } = new Function(`${js}; return { BEATS, CYCLE, frameAt }`)()
assert.equal(frameAt(0, true).pct, 0, "counter starts at 000")
assert.equal(frameAt(BEATS.sew, true).pct, 100, "counter reaches 100 when the ribbon is finished")
assert.equal(frameAt(BEATS.sew + BEATS.hold * 0.5, true).tail, 0, "the word holds whole")
let prev = -1
for (let t = 0; t <= BEATS.sew; t += 0.01) {
  const f = frameAt(t, true)
  assert.ok(f.head >= prev - 1e-9, "the ribbon never runs backwards while it unrolls")
  assert.ok(f.head - prev < 0.012 || prev < 0, `no jump in the unroll at ${t.toFixed(2)} s`)
  prev = f.head
}
prev = -1
for (let t = BEATS.sew + BEATS.hold; t <= BEATS.sew + BEATS.hold + BEATS.unsew; t += 0.01) {
  const f = frameAt(t, true)
  assert.ok(f.tail >= prev - 1e-9 && (prev < 0 || f.tail - prev < 0.012), `the roll-up is smooth at ${t.toFixed(2)} s`)
  prev = f.tail
}
assert.deepEqual(frameAt(CYCLE + 1, true), frameAt(1, true), "loops on a fixed cycle")
assert.equal(frameAt(60, false).pct, 100, "without loop it stays on the finished word")
assert.equal(frameAt(60, false).tail, 0, "without loop it never rolls up")

console.log("stitched-ribbon-preloader: all checks passed")
