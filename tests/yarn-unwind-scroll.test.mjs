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
assert.match(src, /gpu \? null : createWool\(/, "the same wool without WebGL2")
assert.doesNotMatch(src, /setFlat|<svg/)
assert.doesNotMatch(css, /\.dark|prefers-color-scheme/, "one palette in every theme")
assert.match(src, /const bare = !calm && !!wool && !wool\.ready\(\)/, "the opening does not stall on the ball")
assert.match(src, /webglcontextlost[\s\S]*webglcontextrestored/)
assert.doesNotMatch(src, /pointermove|mousemove/, "laid yarn stays put")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region path"), src.indexOf("// #endregion"))
const lib = new Function(stripTypeScriptTypes(region) + ";return{GLYPHS,lettersOf,writeWord,routeOf,resample,sizesOf,scheduleOf,lookup,weave,meshOf}")()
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
    const { pts, rest, word: at } = routeOf({ R: Math.max(T * 2.4, Math.min(em * 0.45, W * 0.12), W < 641 ? W * 0.17 : 0), W, H, T, rows, em, s1: box(W * 0.4, H * 1.4, W * 0.9, H * 1.6), s2: box(W * 0.05, H * 2.2, W * 0.7, H * 2.4), cta: box(W * 0.4, H * 3.8, W * 0.6, H * 3.87), word })
    routes.push([word + " at " + W, pts, T, W])
    // The ball's place only ever moves on as the page scrolls, and it reaches the last sample.
    const line = resample(pts, T / 7)
    const [a, n] = [line.marks[rest], line.x.length]
    const R0 = Math.max(T * 2.4, Math.min(em * 0.45, W * 0.12), W < 641 ? W * 0.17 : 0)
    const R = lib.sizesOf(line.x, W, T, R0, a, T / 7)
    for (let i = a; i < n; i++) assert.ok(Math.min(line.x[i], W - line.x[i]) - R[i] > -1, `${word} at ${W}: ball over the side at sample ${i}`)
    const { plan, from, to } = lib.scheduleOf(line.y, R, a, line.marks[at], H, H * 3, H * 3)
    for (const q of [plan, from, to]) for (let i = a + 1; i < n; i++) assert.ok(q[i] >= q[i - 1] - 2e-3, `${word} at ${W}: schedule goes back at ${i}`)
    // And it never leaps: no bit of scroll lays a whole row of yarn at once.
    for (let s = 0; s < H * 3 - 12; s += 6) for (const q of [plan, from, to]) assert.ok((lib.lookup(q, a, s + 12) - lib.lookup(q, a, s)) * (T / 7) < W, `${word} at ${W}: leap at scroll ${s}`)
    // At rest, or as far behind as a hard scroll can leave it, the whole ball is on screen.
    for (let s = 0; s <= H * 3; s += 7)
      for (const q of [plan, from, to]) {
        const i = Math.round(lib.lookup(q, a, s))
        const over = Math.max(line.y[i] + R[i] - s - H, s - line.y[i] + R[i])
        assert.ok(over < 1, `${word} at ${W}: ball ${over.toFixed(0)}px off screen at scroll ${s}`)
      }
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

// Without WebGL2 the same wool is painted on 2D canvases. Both yarn pieces carry the same painter.
const woolOf = (t) => t.slice(t.indexOf("// #region wool"), t.indexOf("const BAND ="))
const other = readFileSync(at("components/yarn-signature-footer/yarn-signature-footer.tsx"), "utf8").replace(/\r\n/g, "\n")
assert.ok(woolOf(src).length > 1000)
assert.equal(woolOf(src), woolOf(other), "the painter has drifted from yarn-signature-footer")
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
console.log("yarn-unwind-scroll: ok")
