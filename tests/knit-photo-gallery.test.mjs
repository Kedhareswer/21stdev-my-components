// Install-safety and behaviour checks for components/knit-photo-gallery.
// Run: node tests/knit-photo-gallery.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "knit-photo-gallery"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf('].join("\\n")', src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}": ["./components/${slug}/${slug}.tsx"]`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.doesNotMatch(demo, /height=/, "the demo fills whatever preview frame it gets")
assert.doesNotMatch(src + demo, /\bh-full\b/)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/[" ,}]\.([a-z-]+)/g)) assert.match(sel[1], /^kpg-/, "unscoped selector ." + sel[1])
assert.match(css, /max-width:none/)
assert.match(src, /maxWidth: "none"/)
assert.match(css, /touch-action:pan-y/, "a phone must still scroll past the gallery")
assert.match(css, /\.kpg-stage\{position:sticky/)
assert.doesNotMatch(css.match(/\.kpg-root\{[^}]*\}/)[0], /overflow/, "overflow on the section would stop the frame sticking")
assert.doesNotMatch(src, /autoplay|TRIANGLE_STRIP/, "nothing moves by itself, and no loose thread")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /webglcontextlost/)
assert.match(src, /JSON\.stringify\(photos\)/, "an inline photos array must not restart the gallery on every render")
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 4)
const colours = [...src.matchAll(/yarn: "(#\w+)"/g)].map((m) => m[1])
assert.equal(new Set(colours).size, 4, "every strip has its own colour")
assert.equal(new Set(used.map((u) => u[0])).size, 4, "no photo twice")
for (const [, dir, f] of used) assert.ok(existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.match(/\/\/ #region knit\n([\s\S]*?)\/\/ #endregion/)[1].replace(/export /g, "")
const { onTop, gone, toPos, toScroll, laid, plan, REST, TAIL } = new Function(
  stripTypeScriptTypes(region) + "\nreturn { onTop, gone, toPos, toScroll, laid, plan, REST, TAIL }",
)()

// unravelling: starts whole, ends bare, and never knits a stitch back on the way
for (const u of [0, 0.25, 0.5, 0.75, 1]) {
  assert.equal(gone(u, 0), 0)
  assert.equal(gone(u, 1), 1)
  let last = 0
  for (let p = 0; p <= 1; p += 0.01) {
    const g = gone(u, p)
    assert.ok(g >= last - 1e-9 && g - last < 0.08, "one steady direction, no jumps")
    last = g
  }
}
assert.deepEqual(onTop(0, 4), { top: 0, under: 1, pulled: 0 })
assert.equal(onTop(3, 4).top, 3)

// scrolling: opens half undone, only ever moves forward, ends on the last photo whole
assert.ok(Math.abs(toPos(toScroll(REST), 4) - REST) < 1e-9)
assert.equal(toPos(3 + TAIL, 4), 3)
for (const p of [REST, 0.7, 1, 1.5, 2, 2.9, 3]) assert.ok(Math.abs(toPos(toScroll(p), 4) - p) < 1e-9, "a pull and a scroll agree")
let was = 0
for (let s = 0; s <= 3.35; s += 0.01) {
  assert.ok(toPos(s, 4) >= was)
  was = toPos(s, 4)
}
assert.deepEqual([0, 1, 2, 3].map((n) => laid(n, 4)), [0, 3, 5, 6], "strips of three, two and one row")
assert.deepEqual([1, 2, 3, 4, 5].map((n) => laid(n, 6)), [3, 6, 9, 11, 12], "more photos: three rows each until the last two")
assert.equal(laid(1, 2), 1)

for (const [w, h] of [[1440, 720], [784, 660], [390, 720], [1920, 720], [1024, 720]])
  for (const [subject, strips] of [[[0.33, 0.65], 1], [[0.52, 1], 2], [[0.33, 0.65], 3], [[0.275, 0.94], 3]]) {
    const g = plan(w, h, 9.5, 1536, 1024, subject, strips, 4)
    const { x, y, w: pw, h: ph } = g.photo
    assert.ok(x <= 1e-6 && x + pw >= w - 1e-6 && Math.abs(y - (g.band || g.head) * g.row) < 1e-6 && y + ph >= h - 1e-6, "the photo covers the frame")
    assert.ok(Math.abs(pw / ph - 1.5) < 1e-6, "never stretched")
    assert.ok(g.free >= 22, "enough stitches for a word")
    if (!g.band) assert.ok((g.margin + g.free) * g.cell <= x + subject[0] * pw, "the title stays off the subject")
  }

console.log(slug + ": ok")
