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
assert.match(demo, /height="min\(100svh, 720px\)"/, "fits a short preview frame, never grows huge in a tall one")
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
assert.match(src, /const lost = [\s\S]{0,200}pick\(false\)/, "a lost context carries on in 2D")
assert.match(src, /ref=\{plain\}[\s\S]*ref=\{glass\}/, "2D needs a canvas that never held WebGL")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.slice(src.indexOf("// #region maths"), src.indexOf("// #endregion"))
const m = new Function(stripTypeScriptTypes(region) + ";return{depth,bendFor,ribsFor,pillAt,blend,COPY_AT,hairline,paintRibs}")()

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

// the 2D picture: light on top, deep below, hairlines on the ribs, and it moves
const W = 1440
const H = 176
const look = { ribs: 125, bend: 1, copy: 0.21, time: 0, intro: 9, live: 0, pull: 1, lifts: new Float32Array(125), light: [1, 1, 1], left: [0.02, 0.19, 0.24], middle: [0.03, 0.15, 0.2], right: [0.05, 0.12, 0.17] }
const paint = (o) => {
  const out = new Uint32Array(W * H)
  m.paintRibs(out, W, H, { ...look, ...o })
  return out
}
const red = (a, x, y) => a[y * W + x] & 255
const rest = paint({})
assert.ok(rest.every((p) => p >>> 24 === 255), "every pixel painted")
assert.ok(red(rest, 723, 0) > 245 && red(rest, 723, H - 1) < 30)
for (let y = 1; y < H; y++) assert.ok(red(rest, 723, y) <= red(rest, 723, y - 1))
const edge = Math.floor((63 * W) / 125 + 0.5) - 1
assert.ok(red(rest, edge, 80) > red(rest, edge - m.hairline(W, 125), 80) + 4, "hairline")
assert.ok(paint({ intro: 0 }).every((p) => p === 0xffffffff), "the opening starts on the light tone")
const differs = (a, b) => a.some((p, i) => p !== b[i])
assert.ok(differs(paint({ live: 1, time: 5 }), paint({ live: 1, time: 9 })), "drifts")
const lifts = new Float32Array(125)
lifts[60] = 1
const bent = paint({ lifts })
const mid = Math.floor((60.5 * W) / 125)
assert.ok(red(bent, mid - 5, 80) - red(bent, mid + 3, 80) > 8, "a rib under the pointer slants")
for (let y = 0; y < H; y++) assert.equal(bent[y * W + 200], rest[y * W + 200], "ribs far away rest")
console.log("reeded-gradient-hero: ok")
