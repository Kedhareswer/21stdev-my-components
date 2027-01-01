// Install-safety and fan checks for components/folding-fan-gallery.
// Run: node tests/folding-fan-gallery.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "folding-fan-gallery"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /width: "100%"/, "the preview frame is a centred flex box")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)<|(ReturnType|Record|Array)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/["}]\.([a-z-]+)/g)) assert.match(sel[1], /^ffg-/, "unscoped selector ." + sel[1])
assert.equal([...src.matchAll(/<img /g)].length, [...src.matchAll(/<img [^>]*maxWidth: "none"/g)].length)
for (const a of ["prefers-reduced-motion: reduce", "webglcontextlost", "touch-action:pan-y", 'aria-live="polite"', "aria-label={label}", "alt={item.alt}", "<button"]) assert.ok(src.includes(a), a)
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 4)
for (const [, dir, f] of used) assert.ok(dir === slug && existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const lift = (name) => stripTypeScriptTypes(src.split("// #region " + name)[1].split("// #endregion")[0])
const { makeFan, layFan, runFan, place } = new Function(lift("fan") + lift("layout") + ";return {makeFan,layFan,runFan,place}")()

// The fan itself, run without a browser.
const N = 24, SPAN = 2
const sound = (f) => {
  for (let j = 1; j <= N; j++) {
    const gap = f.a[j] - f.a[j - 1]
    assert.ok(gap > 0 && gap <= f.wide * 1.0001, `fold ${j} neither crosses nor tears: ${gap}`)
  }
}
const open = (fps, hold = 8) => {
  const f = makeFan(N, SPAN, false)
  const seen = []
  for (let k = 0; k < 4 * fps; k++) {
    runFan(f, SPAN, hold, 1 / fps)
    sound(f)
    seen.push(f.a[N / 2] / f.a[N])
  }
  return { f, seen }
}
const a = open(60)
assert.ok(Math.abs(a.f.a[N] - SPAN) < 1e-3, "opens all the way")
for (let j = 0; j <= N; j++) assert.ok(Math.abs(a.f.a[j] - (SPAN * j) / N) < 0.01, "pleats even out")
assert.ok(Math.min(...a.seen) < 0.42, "the pleats by the hand pull tight first")
assert.ok(Math.abs(open(144).f.a[N] - a.f.a[N]) < 1e-3, "same rest at 60 and 144 Hz")
const shut = makeFan(N, SPAN, true)
for (let k = 0; k < 240; k++) { runFan(shut, 0, 9, 1 / 60); sound(shut) }
assert.ok(shut.a[N] < 0.01, "folds away behind its stick")
const torn = makeFan(N, SPAN, false)
for (let k = 0; k < 120; k++) { runFan(torn, k % 20 < 10 ? 3 : -1, 24, 0.05); sound(torn) }
layFan(torn, 1)
assert.ok(Math.abs(torn.a[N] - 1) < 1e-9)

// The fan stays inside every frame.
for (const [w, h] of [[1440, 900], [1920, 1080], [1280, 720], [1024, 768], [784, 660], [674, 420], [390, 844], [360, 640], [844, 390]]) {
  const p = place(w, h)
  assert.ok(p.y - p.R > 8 && p.y < h && p.R * Math.cos(p.from) < w / 2, `${w}x${h}`)
}
console.log(slug + ": ok")
