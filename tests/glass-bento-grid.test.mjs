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
// full-bleed: no gradient field, no inset device frame
assert.doesNotMatch(css, /#c95f66|#e99d7d|mix-blend-mode/)
assert.doesNotMatch(css, /\.gbg-surface\{[^}]*(border-radius|background|max-width)/)
// nothing follows or highlights under the mouse, and the date and avatar stay gone
assert.doesNotMatch(src, /pointermove|onPointerMove|onMouse|:hover|--px|--pa\b/)
assert.doesNotMatch(src, /gbg-month|gbg-me\b|gbg-head-r/)
// the material: moving colour is transform only, under a rim drawn above it; no filters or per-card backdrop blur
assert.match(css, /\.gbg-card>\.gbg-fx\{position:absolute/)
assert.match(css, /@keyframes gbg-orbit/)
assert.doesNotMatch(css, /[;{"]filter:/)
assert.equal((css.match(/[^-]backdrop-filter:/g) || []).length, 1, "only the dock blurs what is behind it")
for (const k of css.matchAll(/@keyframes [a-z-]+\{((?:[^{}]+\{[^}]*\})+)\}/g)) for (const d of k[1].matchAll(/([a-z-]+):/g)) assert.match(d[1], /^(transform|opacity)$/, "animates " + d[1])
// motion rests off screen and stops for reduced motion
assert.match(css, /\.gbg-root:not\(\.gbg-run\) \*\{animation-play-state:paused/)
assert.match(css, /prefers-reduced-motion: reduce\)\{\.gbg-root \*[^}]*animation:none/)
assert.match(src, /const go = live && on && !still/)
assert.match(src, /new IntersectionObserver/)
assert.doesNotMatch(src, /io\.disconnect\(\)\n\s+\}\n/, "keep watching, so the loops can rest")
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

// the jar, lifted out and run for real
const jar = src.match(/\/\/ #region jar\n([\s\S]*?)\/\/ #endregion/)[1].replace(/export /g, "")
const { R, pour, step, toss } = new Function(stripTypeScriptTypes(jar) + "; return { R, pour, step, toss }")()
const ts = Array.from({ length: Number(src.match(/const BASE = (\d+)/)[1]) + 4 }, (_, k) => pour(k))
const settle = (label, max) => {
  let rest = 0, n = 0
  for (; n < max && rest < 20; n++) rest = step(ts) < 0.02 ? rest + 1 : 0
  let worst = 0
  ts.forEach((p, i) => {
    assert.ok(p.inside && p.x >= 16 + R - 0.01 && p.x <= 134 - R + 0.01 && p.y >= 54 + R - 0.01 && p.y <= 198 - R + 0.01, label + ": token " + i + " left the jar")
    for (let j = i + 1; j < ts.length; j++) worst = Math.max(worst, 2 * R - Math.hypot(ts[j].x - p.x, ts[j].y - p.y))
  })
  assert.ok(worst < 1.6, label + ": tokens overlap by " + worst.toFixed(2))
  assert.ok(n < max, label + ": never came to rest")
  return label + " " + (n / 120).toFixed(1) + "s, overlap " + worst.toFixed(2)
}
const runs = [settle("pour", 1800)]
for (let k = 1; k < 5; k++) {
  toss(ts, k % 2 ? 1 : 0.62, k)
  runs.push(settle("toss " + k, 1200))
}
console.log(runs.join(" | "))
console.log(slug + ": ok")
