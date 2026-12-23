// Install-safety and behaviour checks for components/sequin-wall-hero.
// Run: node tests/sequin-wall-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "sequin-wall-hero"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo-your-name.tsx", "demo.tsx", slug + ".tsx"])
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height=\{\d+\}/)
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)</)
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))
assert.doesNotMatch(css, /`|\$\{|@import/)
assert.match(css, /canvas\{[^}]*max-width:none/)
assert.match(src, /prefers-reduced-motion: reduce/)
assert.match(src, /new IntersectionObserver/)
assert.match(css, /touch-action:pan-y/)
assert.match(src, /onFlat\(!scene\)/, "plain curtain without WebGL2")
assert.match(src, /webglcontextlost[\s\S]*webglcontextrestored/)
assert.match(src, /COMPILE_STATUS\)\) return null/, "a failed shader falls back")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region glyphs"), src.indexOf("// #endregion"))
const { GLYPHS, rowsOf, widthOf, fitOf } = new Function(stripTypeScriptTypes(region) + ";return{GLYPHS,rowsOf,widthOf,fitOf}")()
for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!-") {
  assert.ok(GLYPHS[c], "no glyph for " + c)
  const [w, ...strokes] = GLYPHS[c]
  for (const [x, y] of strokes.flat()) assert.ok(x >= -0.05 && x <= w + 0.06 && y >= -0.05 && y <= 1.06, `${c} leaves its box: ${x},${y} of ${w}`)
}
assert.deepEqual(rowsOf("Kedhar", false), ["KEDHAR"])
assert.deepEqual(rowsOf("Kedhar", true), ["KED", "HAR"])
assert.deepEqual(rowsOf("José Díaz", false), ["JOSE", "DIAZ"])
assert.deepEqual(rowsOf("  ??  ", false), [])
assert.ok(widthOf("KEDHAR") > widthOf("KED"))
assert.deepEqual(rowsOf("Kedhareswer", true), ["KEDHAR", "ESWER"])

// Whatever the name, its ink (letters plus the finger's width) stays on the curtain.
for (const name of ["AI", "Kedhar", "Kedhareswer", "Kedhareswer Naidu", "J. R!", "WWWWWWWWWWW", "", "I"])
  for (const [w, hem, narrow] of [[1440, 697, false], [1920, 837, false], [674, 300, false], [390, 590, true], [390, 490, true]]) {
    const { rows, sx, sy } = fitOf(name, w, hem, narrow)
    const wide = Math.max(0, ...rows.map(widthOf)) * sx + sx * 0.256
    const tall = sy * (1 + 1.36 * Math.max(0, rows.length - 1)) + sy * 0.21
    assert.ok(sx > 0 && sy > 0 && wide <= w * 0.9 && tall <= hem * 0.85, `${name} at ${w}: ${wide} x ${tall}`)
  }
console.log("sequin-wall-hero: ok")
