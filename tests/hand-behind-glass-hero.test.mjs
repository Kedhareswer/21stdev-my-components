// Install-safety, behaviour and hand-anatomy checks for components/hand-behind-glass-hero.
// Run: node tests/hand-behind-glass-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { createRequire } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "hand-behind-glass-hero"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /width: "100%"/, "the preview frame is a centred flex box")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)<|(ReturnType|Record|Partial|Array)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
assert.ok(css.length > 500, "found the stylesheet")
for (const sel of css.matchAll(/["}]\.([a-z-]+)/g)) assert.match(sel[1], /^hbg-/, "unscoped selector ." + sel[1])
assert.doesNotMatch(src.replace(/^\/\/.*$/gm, ""), /https?:\/\//, "loads nothing from the network")
assert.match(src, /prefers-reduced-motion: reduce/)
assert.match(src, /webglcontextlost/)
assert.match(src, /visibilitychange/, "rests in a hidden tab")
assert.match(src, /IntersectionObserver/, "rests off screen")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

// the hand itself: pose it and check it is a hand, not a heap of parts
const ts = createRequire(import.meta.url)("typescript")
const region = src.slice(src.indexOf("// #region hand"), src.indexOf("// #endregion"))
const js = ts.transpileModule(region, { compilerOptions: { target: "ES2022" } }).outputText
const { poseHand, REST, FLAT, THUMB, CONES } = new Function(js + "\nreturn { poseHand, REST, FLAT, THUMB, CONES }")()
for (const [name, pose] of Object.entries({ REST, FLAT, THUMB })) {
  const cones = new Float32Array(CONES * 8)
  poseHand(pose, cones)
  let near = 1e9, low = 1e9, high = -1e9
  for (let i = 0; i < cones.length; i += 4) {
    assert.ok(cones.slice(i, i + 4).every(Number.isFinite), name + " is finite")
    assert.ok(cones[i + 3] > 0.3, name + " has flesh on every bone")
    near = Math.min(near, cones[i + 2] - cones[i + 3])
    low = Math.min(low, cones[i + 1])
    high = Math.max(high, cones[i + 1])
  }
  assert.ok(near > -0.4 && near < 0.2, `${name} touches the pane and does not go through it (${near})`)
  assert.ok(high - low > 8, name + " has the size of a hand and forearm")
}
console.log(slug + ": ok")
