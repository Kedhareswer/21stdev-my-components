// Install-safety and behaviour checks for components/flipbook-preloader-hero.
// Run: node tests/flipbook-preloader-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "flipbook-preloader-hero"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const readme = readFileSync(at(`components/${slug}/README.md`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}": ["./components/${slug}/${slug}.tsx"]`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height="min\(100svh, \d+px\)"/, "the demo must fit a short preview frame")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo|Callback)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/[" ,}{]\.([a-z-]+)/g)) assert.match(sel[1], /^fph-/, "unscoped selector ." + sel[1])
assert.doesNotMatch(css, /[" ,}]\[data-/, "state selectors start at .fph-in")
assert.match(css, /\.fph-root\{[^}]*width:100%[^}]*container-type:size[^}]*box-sizing:border-box/)
assert.doesNotMatch(css, /@container[^{]*\{\.fph-root\{/, "a container cannot restyle itself; size rules go on .fph-in")
assert.match(css, /img\{[^}]*max-width:none/)
assert.match(src, /maxWidth: "none"/)
assert.match(css, /prefers-reduced-motion: reduce/)
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /e\[e\.length - 1\]\.isIntersecting/, "read the last observer entry")
assert.doesNotMatch(src, /rotate[XYZ]?\(|perspective|rotate:/, "flat: no tilt, no 3D")
assert.doesNotMatch(css, /scale:1\.\d|scale\(1\.\d/, "nothing is enlarged past its layout size")
assert.doesNotMatch(src, /<button|<a\b|onClick|onKeyDown/, "it runs by itself: no controls")
assert.match(src, /document\.fonts\.load/, "the preloader waits for the lettering face")
assert.match(src, /window\.setTimeout\(\(\) => \(ready = true\), 6000\)/, "the wait is capped")
assert.match(src, /clamp\(\(now - last\) \/ 1000, 0, 0\.05\)/, "a hidden tab must not make the book jump")
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 6)
for (const [, dir, f] of used) assert.ok(dir === slug && existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")
// nothing of the piece that inspired it
assert.doesNotMatch(src + demo + readme, /made in |template by|designed by/i)
assert.doesNotMatch(src + demo, /https?:\/\/(?!kedhar-components\.pages\.dev\/|fonts\.googleapis\.com\/)/, "no third-party links")

// the flipbook maths, lifted out of the component
const region = src.match(/\/\/ #region flip\n([\s\S]*?)\/\/ #endregion/)[1].replace(/export /g, "")
const { frameAt, landTime, flipOrder, flipTimes } = new Function(
  "const STEP = 0.14;" + stripTypeScriptTypes(region) + "; return { frameAt, landTime, flipOrder, flipTimes }",
)()
for (let n = 2; n <= 8; n++) {
  assert.equal(frameAt(n, 0), 1 % n, "the book opens on the second picture")
  const t = landTime(n, 3.2)
  assert.ok(t >= 3.2 - 1e-9 && t < 3.2 + n * 0.14 + 1e-9, "lands soon after the shortest time")
  assert.equal(frameAt(n, Math.round(t / 0.14)), 0, "lands on the first picture")
  for (let from = 0; from < n; from++) {
    const o = flipOrder(n, from, (from + 1) % n)
    assert.equal(o[o.length - 1], (from + 1) % n, "ends on the next picture")
    assert.ok(o.length >= Math.min(3, n) && o.length <= 8)
    for (let i = 1; i < o.length; i++) assert.equal(o[i], (o[i - 1] + 1) % n, "flicks forwards one at a time")
    assert.notEqual(o[0], from, "the first flick changes the picture")
  }
}
assert.deepEqual(flipOrder(6, 0, 1), [1, 2, 3, 4, 5, 0, 1])
assert.deepEqual(flipOrder(6, 2, 2), [])
assert.deepEqual(flipOrder(1, 0, 0), [])
const times = flipTimes(7)
assert.equal(times[0], 0)
for (let i = 2; i < times.length; i++) assert.ok(times[i] - times[i - 1] > times[i - 1] - times[i - 2], "each hold is longer than the last")
assert.ok(times[6] < 1, "a flick settles in under a second")
console.log(slug + ": ok")
