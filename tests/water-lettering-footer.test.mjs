// Install-safety and layout checks for components/water-lettering-footer.
// Run: node tests/water-lettering-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "water-lettering-footer"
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
for (const sel of css.matchAll(/["}]\.([a-z-]+)/g)) assert.match(sel[1], /^wlf-/, "unscoped selector ." + sel[1])
assert.match(src, /prefers-reduced-motion: reduce/)
assert.match(src, /webglcontextlost/)
assert.match(src, /visibilitychange/, "rests in a hidden tab")
assert.match(src, /IntersectionObserver/, "rests off screen")
assert.match(src, /Math\.min\(owed \+ Math\.min\(gap, 50\) \/ 1000, 2 \* STEP\)/, "never chases lost time")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")
assert.match(src, /<footer ref=\{root\}/)
for (const part of ["wlf-cta", "wlf-link", "wlf-row", "suppressHydrationWarning"]) assert.ok(src.includes(part), part)
console.log(slug + ": ok")
