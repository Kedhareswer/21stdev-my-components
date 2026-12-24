// Install-safety and behaviour checks for components/colour-split-picker.
// Run: node tests/colour-split-picker.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "colour-split-picker"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}": ["./components/${slug}/${slug}.tsx"]`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height="min\(100svh, \d+px\)"/, "the demo must fit a short preview frame")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo|Callback)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/[" ,}]\.([a-z-]+)/g)) assert.match(sel[1], /^csp-/, "unscoped selector ." + sel[1])
assert.match(css, /img\{[^}]*max-width:none/)
assert.match(src, /maxWidth: "none"/)
assert.match(css, /prefers-reduced-motion: reduce/)
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/)
assert.match(src, /new IntersectionObserver/)
assert.match(src, /e\[e\.length - 1\]\.isIntersecting/, "read the last observer entry")
assert.doesNotMatch(css, /@container[^{]*\{\.csp-root\{/, "a container cannot restyle itself; size rules go on .csp-in")
assert.doesNotMatch(css, /"\.csp-(name|line)\{/, "name and line rules must outrank the button reset")
assert.doesNotMatch(src, /rotate[XY]\(|perspective/, "flat: no tilt, no 3D")
assert.match(src, /role="slider"/)
assert.match(src, /e\.key !== "ArrowLeft" && e\.key !== "ArrowRight"/, "arrow keys move a line")
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 4)
for (const [, dir, f] of used) assert.ok(dir === slug && existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

// the strip maths, lifted out of the component
const region = src.match(/\/\/ #region split\n([\s\S]*?)\/\/ #endregion/)[1].replace(/export /g, "")
const { layout, moveLine, widest } = new Function(
  "const SLIVER = 0.045; const clamp = (x, a, b) => Math.min(b, Math.max(a, x));" + stripTypeScriptTypes(region) + "; return { layout, moveLine, widest }",
)()
assert.deepEqual(layout(4, -1), [0, 0.25, 0.5, 0.75, 1])
assert.equal(widest(layout(4, -1)), -1, "even strips pick nothing")
for (let k = 0; k < 4; k++) {
  const t = layout(4, k)
  assert.equal(widest(t), k)
  for (let i = 0; i < 4; i++) assert.ok(t[i + 1] - t[i] >= 0.045 - 1e-9, "no strip thinner than a sliver")
}
const pushed = moveLine(layout(4, -1), 1, 0.99)
for (let i = 0; i < 4; i++) assert.ok(pushed[i + 1] - pushed[i] >= 0.045 - 1e-9, "a dragged line pushes its neighbours")
assert.equal(widest(pushed), 0)
assert.equal(pushed[0], 0)
assert.equal(pushed[4], 1)
assert.deepEqual(layout(2, 1).map((v) => +v.toFixed(3)), [0, 0.045, 1], "works with two photos")
console.log(slug + ": ok")
