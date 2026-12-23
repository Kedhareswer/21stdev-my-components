// Install-safety and behaviour checks for components/reeded-gradient-hero.
// Run: node tests/reeded-gradient-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "reeded-gradient-hero"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"])
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height=\{\d+\}/)
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)</)
for (const name of ["ReededGradient", "LiquidNav", "ReededGradientHero"]) assert.match(src, new RegExp(`export function ${name}\\(`))
assert.match(src, /export default ReededGradientHero/)

const css = src.slice(src.indexOf("const CSS = `") + 13, src.lastIndexOf("`"))
assert.doesNotMatch(css, /`|\$\{|@import/)
assert.doesNotMatch(css, /(^|[},])\s*(\*|body|html|:root)\s*\{/m)
assert.match(css, /canvas\{[^}]*max-width:none/)
assert.match(css, /prefers-reduced-motion:reduce/)
assert.match(css, /:focus-visible/)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /COMPILE_STATUS\)\) return null/, "a failed shader falls back")
assert.match(src, /webglcontextlost[\s\S]*webglcontextrestored/)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region maths"), src.indexOf("// #endregion"))
const m = new Function(stripTypeScriptTypes(region) + ";return{depth,bendFor,ribsFor,pillAt,blend,COPY_AT}")()

// tone: light on top, dark at the bottom, never reversing
assert.ok(m.depth(0) < 0.01 && m.depth(1) > 0.93)
for (let v = 0; v < 1; v += 0.01) assert.ok(m.depth(v + 0.01) >= m.depth(v))
// the same tone meets the copy wherever it starts
for (const top of [0.36, 0.5, m.COPY_AT, 0.64]) assert.ok(Math.abs(Math.pow(top, m.bendFor(top)) - m.COPY_AT) < 1e-9)
// 125 ribs across the 1440 x 880 design; never mush on a phone
assert.equal(m.ribsFor(1440, 880), 125)
for (const [w, h] of [[390, 844], [674, 420], [1024, 768], [1920, 1080], [3840, 2160]]) assert.ok(w / m.ribsFor(w, h) >= 8 && w / m.ribsFor(w, h) <= 18)
assert.equal(m.ribsFor(1000, 800, 20), 50)
// pills: full height in the middle, a neck at each join, nothing outside
const joins = [0, 90, 200, 280]
assert.equal(m.pillAt(145, joins, 20, 8, 22), 20)
assert.equal(m.pillAt(90, joins, 20, 8, 22), 8)
assert.equal(m.pillAt(-1, joins, 20, 8, 22), 0)
assert.ok(m.blend(20, 23, 4) >= 23)
console.log("reeded-gradient-hero: ok")
