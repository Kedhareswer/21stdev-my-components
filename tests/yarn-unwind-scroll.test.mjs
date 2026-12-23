// Install-safety and behaviour checks for components/yarn-unwind-scroll.
// Run: node tests/yarn-unwind-scroll.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "yarn-unwind-scroll"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"])
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)</)
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))
assert.doesNotMatch(css, /`|\$\{|@import/)
assert.match(css, /canvas[^}]*max-width:none/)
assert.match(src, /prefers-reduced-motion: reduce/)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /setFlat\(\{/, "a flat line without WebGL2")
assert.match(src, /webglcontextlost[\s\S]*webglcontextrestored/)
assert.doesNotMatch(src, /pointermove|mousemove/, "laid yarn stays put")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region path"), src.indexOf("// #endregion"))
const lib = new Function(stripTypeScriptTypes(region) + ";return{GLYPHS,lettersOf,writeWord,routeOf,resample,scheduleOf,lookup,weave,meshOf}")()
const { GLYPHS, lettersOf, writeWord, routeOf, resample, meshOf } = lib

for (const c of "abcdefghijklmnopqrstuvwxyz") assert.ok(GLYPHS[c]?.length > 3, "no glyph for " + c)
assert.equal(lettersOf("José D."), "josed")
for (const w of ["kedhar", "ada", "jqxyzfgp", "i", ""])
  for (const [x, y] of writeWord(w, { l: 100, t: 50, r: 900, b: 400 })) assert.ok(x >= 99.9 && x <= 900.1 && y >= 49.9 && y <= 400.1, w + " leaves its box")

const box = (l, t, r, b) => ({ l, t, r, b })
const routes = []
for (const [W, H, em] of [[1440, 900, 219], [1024, 768, 155], [390, 844, 59]])
  for (const word of ["kedhar", "ada", "williams"]) {
    const T = Math.max(8, em * 0.15)
    const lh = W < 641 ? 1.3 : 1
    const rows = [[0.05, 0.9], [0.3, 0.95], [0.14, 0.76]].map(([l, r], i) => box(l * W, H * 0.085 + em * lh * i, r * W, H * 0.085 + em * lh * (i + 1)))
    const { pts, rest, word: at } = routeOf({ R: em * 0.5, W, H, T, rows, em, s1: box(W * 0.4, H * 1.4, W * 0.9, H * 1.6), s2: box(W * 0.05, H * 2.2, W * 0.7, H * 2.4), cta: box(W * 0.4, H * 3.8, W * 0.6, H * 3.87), word })
    routes.push([word + " at " + W, pts, T, W])
    // The ball's place only ever moves on as the page scrolls, and it reaches the last sample.
    const line = resample(pts, T / 7)
    const plan = lib.scheduleOf(line.y, line.marks[rest], line.marks[at], H, H * 3, H * 3)
    for (let i = line.marks[rest] + 1; i < plan.length; i++) assert.ok(plan[i] >= plan[i - 1] - 1e-3, "schedule goes back at " + i)
    assert.equal(lib.lookup(plan, line.marks[rest], 0), line.marks[rest])
    assert.equal(lib.lookup(plan, line.marks[rest], H * 3), plan.length - 1)
  }
for (const [name, pts, T, W] of routes) {
  const ds = T / 7
  const { x, y, marks } = resample(pts, ds)
  assert.equal(marks.length, pts.length)
  for (let i = 1; i < x.length; i++) {
    const d = Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1])
    assert.ok(d > ds * 0.6 && d < ds * 1.02, `${name}: uneven sample ${i}, ${d / ds}`)
  }
  const mesh = meshOf(x, y, T, ds, 7, new Uint8Array(x.length))
  assert.equal(mesh.length, (x.length - 1) * 2 * 4 * 11)
  assert.ok(mesh.every(Number.isFinite), name + ": the mesh has a hole")
}
assert.deepEqual([...lib.weave(Uint8Array.from([0, 1, 1, 0, 1, 0, 1, 1]))], [0, 0, 0, 0, 1, 0, 0, 0], "over, under, over")
console.log("yarn-unwind-scroll: ok")
