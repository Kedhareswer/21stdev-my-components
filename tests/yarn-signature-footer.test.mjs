// Install-safety and behaviour checks for components/yarn-signature-footer.
// Run: node tests/yarn-signature-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "yarn-signature-footer"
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
assert.match(src, /gpu \? null : createWool\(/, "the same wool without WebGL2")
assert.doesNotMatch(src, /setFlat|<svg/)
assert.doesNotMatch(css, /\.dark|prefers-color-scheme/, "one palette in every theme")
assert.match(css, /min-height:max\(calc\(var\(--ysf-h\)\*\.46\),min\(29\.5cqw,calc\(var\(--ysf-h\) - 330px\)\)\)/, "short frames fit the whole footer")
assert.match(src, /webglcontextlost[\s\S]*webglcontextrestored/)
assert.doesNotMatch(src, /pointermove|mousemove/, "laid yarn stays put")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region path"), src.indexOf("// #endregion"))
const lib = new Function(stripTypeScriptTypes(region) + ";return{GLYPHS,lettersOf,writeWord,routeOf,resample,meshOf}")()
const { GLYPHS, lettersOf, writeWord, routeOf, resample, meshOf } = lib

for (const c of "abcdefghijklmnopqrstuvwxyz") assert.ok(GLYPHS[c]?.length > 3, "no glyph for " + c)
assert.equal(lettersOf("José D."), "josed")
for (const w of ["kedhar", "ada", "jqxyzfgp", "i", ""])
  for (const [x, y] of writeWord(w, { l: 100, t: 50, r: 900, b: 400 })) assert.ok(x >= 99.9 && x <= 900.1 && y >= 49.9 && y <= 400.1, w + " leaves its box")

const routes = []
for (const [W, h] of [[1440, 500], [1024, 420], [390, 390]])
  for (const word of ["kedhar", "ada", "williams"]) {
    const T = W / 40
    routes.push([word + " at " + W, routeOf({ W, T, R: T * 2.7, pen: { l: 0, r: W, t: 340, b: 340 + h }, word }), T, W])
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
for (const [name, pts, , W] of routes) assert.ok(pts.slice(1).every(([x]) => x > 0 && x < W), name + " leaves the footer")

// Without WebGL2 the same wool is painted on 2D canvases. Both yarn pieces carry the same painter.
const woolOf = (t) => t.slice(t.indexOf("// #region wool"), t.indexOf("const BAND ="))
const other = readFileSync(at("components/yarn-unwind-scroll/yarn-unwind-scroll.tsx"), "utf8").replace(/\r\n/g, "\n")
assert.ok(woolOf(src).length > 1000)
assert.equal(woolOf(src), woolOf(other), "the painter has drifted from yarn-unwind-scroll")
const pure = src.slice(src.indexOf("// #region wool"), src.indexOf("// #endregion", src.indexOf("// #region wool")))
const shared = src.match(/^const (?:STRIDE|LEAD|GRAIN)\b.*$/gm)?.join("\n") ?? ""
const wool = new Function(stripTypeScriptTypes(shared + "\n" + pure) + ";return{strandTile}")()
{
  const T = 30
  const line = resample([[20, 60], [120, 64], [240, 56], [360, 60]], T / 7)
  const mesh = meshOf(line.x, line.y, T, T / 7, 7, new Uint8Array(line.x.length))
  const tile = wool.strandTile(mesh, 30, 35, 1, { q: 1, T, end: 1e6, yarn: [0.93, 0.18, 0.42], ink: null })
  assert.ok(tile, "a piece of yarn paints something")
}
console.log("yarn-signature-footer: ok")
