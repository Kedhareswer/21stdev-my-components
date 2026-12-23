// Install-safety and behaviour checks for components/day-night-sheet-hero.
// Run: node tests/day-night-sheet-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "day-night-sheet-hero"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height="min\(100svh, \d+px\)"/, "fits 21st's short preview frame")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/["}]\.([a-z-]+)/g)) assert.match(sel[1], /^dns-/, "unscoped selector ." + sel[1])
assert.match(css, /canvas\{[^}]*max-width:none/)
assert.match(src, /prefers-reduced-motion: reduce/)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /crossOrigin = "anonymous"/)
assert.match(src, /if \(made\) host\.prepend\(cv\)\s+else made = plain\(\)/, "no WebGL2: the 2D painter takes over")
assert.match(src, /webglcontextlost[\s\S]{0,260}scene = plain\(\)/, "a context that never returns: the 2D painter takes over")
assert.match(src, /COMPILE_STATUS\)\) return null/)
assert.doesNotMatch(src, /rotate[XY]\(|perspective/, "flat: no tilt, no 3D")
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 2)
for (const [, dir, f] of used) assert.ok(dir === slug && existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")
assert.match(src, /<h1 className="dns-name">\{name\}<\/h1>/, "the name is real text")
assert.match(src, /link\.sheet \? r\(0\)/, "waits for the font before drawing the word")
console.log(slug + ": ok")
