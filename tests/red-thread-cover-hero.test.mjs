// Install-safety and behaviour checks for components/red-thread-cover-hero.
// Run: node tests/red-thread-cover-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "red-thread-cover-hero"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf('].join("\\n")'))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}": ["./components/${slug}/${slug}.tsx"]`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height="min\(100svh, \d+px\)"/, "the demo must fit a short preview frame")
assert.doesNotMatch(src + demo, /\bh-full\b/)
assert.ok(css.length > 2000)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/[ ,}{"]\.([a-z-]+)/g)) assert.match(sel[1], /^rth-/, "unscoped selector ." + sel[1])
assert.doesNotMatch(css, /(^|[,}"])\s*(\*|body|html|:root)\s*\{/m, "no global resets")
assert.match(css, /\.rth-root\{[^}]*width:100%[^}]*box-sizing:border-box/)
// the screen is pinned inside a taller root; both heights are definite lengths
assert.match(css, /\.rth-stage\{position:sticky;top:0;width:100%;height:var\(--rth-h\)[^}]*container-type:size/)
assert.match(src, /height: "calc\(var\(--rth-h\) \* " \+ \(1 \+ \(count - 1\) \* chapter\) \+ "\)"/)
assert.match(css, /img\{[^}]*max-width:none/)
assert.match(src, /maxWidth: "none"/)
assert.match(css, /prefers-reduced-motion: reduce/)
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/)
// scroll-driven: one eased scroll value drives everything, and nothing changes on a timer after the opening
assert.match(src, /x \+ \(goal - x\) \* 0\.14/, "scroll input is eased")
assert.doesNotMatch(src, /setInterval|IntersectionObserver/)
assert.doesNotMatch(css, /\.rth-(ln|plate|line)[^{]*\{[^}]*transition/, "scroll-driven parts carry no CSS transition")
// fixed palette on the piece's own root, so light and dark hosts match
assert.match(src, /"--rth-paper": "#eceae4"/)
assert.doesNotMatch(src, /text-foreground|bg-background|getComputedStyle/)
// one colour: red appears only through the variable
assert.equal((src.match(/#e3261c/g) || []).length, 1)
// the cover change is never a crossfade: images switch with no opacity transition, only while shut
assert.doesNotMatch(css, /\.rth-plate img\{[^}]*transition/)
const { story } = await import("data:text/javascript," + encodeURIComponent(
  "const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));const ease=(t)=>(t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2);" +
  src.slice(src.indexOf("// #region story"), src.indexOf("// #endregion story")).replace(/: number/g, "")))
let prev = 0
for (let i = 0; i <= 3000; i++) {
  const p = i / 1000, s = story(p, 4)
  if (s.at !== prev) { assert.ok(s.c > 49.9, "photo swapped while open at " + p); prev = s.at }
  if (s.c > 0.01) assert.ok(s.ly < 0.001 && Math.abs(s.a1) > 117 && Math.abs(s.a2) > 117, "photo moves only with the line at the centre and the sentence gone, at " + p)
  if (s.ly < 0.5) assert.ok(Math.abs(s.a1) > 117 && Math.abs(s.a2) > 117, "the sentence is out while the line is in the upper half, at " + p)
  assert.ok(s.f >= 0 && s.f <= 1)
}
for (let k = 0; k < 4; k++) { const s = story(k, 4); assert.deepEqual([s.at, s.a1 + 0, s.a2 + 0, s.c, s.ly, s.op], [k, 0, 0, 0, 1, 1]); assert.equal(s.f, (k + 1) / 4) }
assert.equal(story(0, 1).at, 0)
// the thread sits behind the photo, and the sentence waits for it to drop
assert.match(css, /\.rth-line\{[^}]*z-index:1/)
assert.match(css, /\.rth-plate\{[^}]*z-index:2/)
// words, not icons
assert.doesNotMatch(src, /<svg|aria-label="(Open|Close) menu"/)
for (const w of ["Menu", "Close"]) assert.match(src, new RegExp(">\\s*" + w + "\\s*<"))
assert.match(src, /"Back to start" : "Next"/)
assert.match(src, /window\.setTimeout\(\(\) => \(ready = true\), 6000\)/, "the wait is capped")
assert.doesNotMatch(src, /scale\(1\.\d|scale:1\.\d/, "nothing is enlarged past its layout size")
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 4)
for (const [, dir, f] of used) assert.ok(dir === slug && existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
for (const m of src.matchAll(/line[12]: "([^"]+)"/g)) assert.ok(m[1].length <= 18, "line too long: " + m[1])
console.log("ok red-thread-cover-hero")
