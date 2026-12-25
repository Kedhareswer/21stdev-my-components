// Install-safety and behaviour checks for components/glass-bento-grid.
// Run: node tests/glass-bento-grid.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "glass-bento-grid"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react", "react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}": ["./components/${slug}/${slug}.tsx"]`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(src, /style=\{\{ height \}\}/, "the root takes the height prop")
assert.match(demo, /height="min\(100svh, \d+px\)"/, "the demo must fit a short preview frame")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo|Callback)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/[" ,}>]\.([a-z-]+)/g)) assert.match(sel[1], /^gbg-/, "unscoped selector ." + sel[1])
assert.doesNotMatch(css, /[",}](\*|body|html|:root)[ {,]/, "no bare resets")
assert.match(css, /@keyframes gbg-/, "keyframes are namespaced")
assert.doesNotMatch(src, /<img|url\(http|https?:\/\//, "drawn in code: no images, no remote assets")
assert.match(src, /maxWidth: "none"/)
// fixed palette: nothing reads the host theme
assert.doesNotMatch(src, /var\(--color-|text-foreground|bg-background|getComputedStyle/)
// sizes come from one unit set on a child of the container, never on the container itself
assert.match(css, /\.gbg-root\{[^}]*container-type:size/)
assert.match(css, /\.gbg-stage\{[^}]*--u:min\(calc\(100cqw \/ 144\),calc\(100cqh \/ 90\)\)/)
assert.doesNotMatch(css, /\.gbg-root\{[^}]*cq[wh]/)
assert.equal((css.match(/container-type/g) || []).length, 1, "a nested container would re-base the unit")
assert.match(css, /@container \(max-aspect-ratio: 4 \/ 5\)/, "portrait restack")
// full-bleed: no gradient field, no inset device frame, and the pointer light is per card with no blend blob
assert.doesNotMatch(css, /#c95f66|#e99d7d|mix-blend-mode/)
assert.doesNotMatch(css, /\.gbg-surface\{[^}]*(border-radius|background|max-width)/)
assert.match(css, /\.gbg-card::after\{[^}]*opacity:var\(--pa,0\)/)
assert.match(src, /own\[k\] \+= \(on - own\[k\]\)/, "each card eases its own wash")
// motion
assert.match(css, /prefers-reduced-motion: reduce/)
assert.equal((src.match(/matchMedia\("\(prefers-reduced-motion: reduce\)"\)/g) || []).length, 2)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /e\[e\.length - 1\]\.isIntersecting/, "read the last observer entry")
assert.doesNotMatch(css, /transform:none/, "restate transforms instead of erasing them")
// nine cards, each with content
const cards = [...src.matchAll(/\{\.\.\.card\("([a-z]+)", \d\)\}/g)].map((m) => m[1])
assert.deepEqual(cards, ["jar", "tasks", "time", "done", "cons", "late", "quote", "voice", "note"])
for (const id of cards) assert.match(css, new RegExp("\\.gbg-c-" + id + "\\{grid-column:"), "placement for " + id)
assert.match(src, /role="checkbox"/)
assert.match(src, /aria-pressed=\{group === k\}/)
assert.doesNotMatch(src, /lorem/i, "no filler")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

// the habit grid, lifted out of the component: the card's numbers must be true
const region = src.match(/\/\/ #region heat\n([\s\S]*?)\/\/ #endregion/)[1].replace(/export /g, "")
const { heat } = new Function(stripTypeScriptTypes(region) + "; return { heat }")()
const cells = heat(16, 7, 52, 11)
assert.equal(cells.length, 112)
assert.equal(cells.filter(Boolean).length, 52)
assert.equal(Math.round((52 / 112) * 100), 46, "46% is 52 of 112 days")
assert.match(src, /const SHIPPED = 52\b/)
assert.match(src, /<Count to=\{46\}/)
assert.deepEqual(heat(16, 7, 52, 11), cells, "same seed, same grid")
assert.equal(heat(4, 2, 99, 1).filter(Boolean).length, 8, "never more than the grid holds")
assert.equal(heat(4, 2, 0, 1).filter(Boolean).length, 0)
const nights = JSON.parse(src.match(/const NIGHTS = (\[[^\]]+\])/)[1])
assert.equal(nights.length, 6, "six lit dots for 6×")
assert.match(src, /<Count to=\{6\}/)
console.log(slug + ": ok")
