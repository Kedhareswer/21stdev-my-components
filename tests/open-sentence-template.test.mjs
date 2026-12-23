// Install-safety and behaviour checks for components/open-sentence-template.
// Run: node tests/open-sentence-template.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "open-sentence-template"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.match(src, /^"use client"\n\nimport \* as React from "react"/)
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /height = "100svh"/)
assert.match(demo, /height=\{\d+\}/)
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)</)
assert.ok(css.length > 500)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/["}]\.([a-z-]+)/g)) assert.match(sel[1], /^ost-/, "unscoped selector ." + sel[1])
assert.match(css, /max-width:none/)
assert.match(css, /prefers-reduced-motion:reduce/)
assert.match(src, /ws\.forEach\(\(w\) => ro\.observe\(w\)\)/, "a late font must re-measure the lines")

assert.match(src, /\}, \[count, content\]\)/, "an inline projects array must not restart the page")
assert.doesNotMatch(src, /\[[^\]\n]*\bprojects\b[^\]\n]*\]\)$/m)
assert.match(src, /auto && count > 1 && active === i/, "one project has no timer to run")

const used = [...src.matchAll(/MEDIA \+ "([\w-]+\.(?:webp|mp4))"/g)].map((m) => m[1])
assert.equal(used.length, 8)
assert.equal(new Set(used).size, 8, "no picture twice")
for (const f of used) assert.ok(existsSync(at(`dev/public/${slug}/${f}`)), f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region motion"), src.indexOf("// #endregion"))
const js = stripTypeScriptTypes(region).replace(/export function/g, "function")
const { step, linesOf, shareGap } = new Function(js + "\nreturn { step, linesOf, shareGap }")()

// the spring arrives, never overshoots, and survives a change of target half way
const s = { x: 0, v: 0, to: 100 }
for (let i = 0, was = 0; i < 180; i++, was = s.x) {
  step(s, 1 / 60, 6.2)
  assert.ok(s.x >= was - 1e-9 && s.x <= 100 + 1e-9)
}
assert.ok(Math.abs(s.x - 100) < 0.01)
Object.assign(s, { x: 0, v: 0, to: 100 })
for (let i = 0; i < 12; i++) step(s, 1 / 60, 6.2)
s.to = 0
for (let i = 0; i < 180; i++) step(s, 1 / 60, 6.2)
assert.ok(Math.abs(s.x) < 0.01)

assert.deepEqual(linesOf([10, 12, 10, 60, 61, 110], 20), [0, 0, 0, 1, 1, 2])
assert.deepEqual(linesOf([], 20), [])

// pictures sharing a line never touch or leave the column, whatever each one's progress
const slots = [[80, 130], [700, 750]]
for (let a = 0; a <= 1; a += 0.05)
  for (let b = 0; b <= 1; b += 0.05) {
    const [p, q] = shareGap(slots, [a, b], 1280, 12)
    // a closed picture has no width and is not drawn
    for (const [l, r] of [p, q]) if (r - l > 0.5) assert.ok(l >= 0 && r <= 1280 + 1e-6, `${a} ${b}`)
    if (p[1] - p[0] > 0.5 && q[1] - q[0] > 0.5) assert.ok(q[0] - p[1] >= 12 - 1e-6, `${a} ${b}`)
  }
assert.deepEqual(shareGap(slots, [1, 0], 1280, 12)[0], [0, 1280])
assert.deepEqual(shareGap(slots, [0, 1], 1280, 12)[1], [0, 1280])
console.log(slug + ": ok")
