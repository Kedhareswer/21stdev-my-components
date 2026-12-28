import assert from "node:assert/strict"
import { existsSync, readdirSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = "components/smoke-headline-hero"
const src = readFileSync(dir + "/smoke-headline-hero.tsx", "utf8")
const demo = readFileSync(dir + "/demo.tsx", "utf8")

assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", "smoke-headline-hero.tsx"])
assert.deepEqual([...src.matchAll(/^import .* from "(.+)"/gm)].map((m) => m[1]), ["react"])
assert.match(readFileSync("tsconfig.json", "utf8"), /"@\/components\/ui\/smoke-headline-hero": \["\.\/components\/smoke-headline-hero\/smoke-headline-hero\.tsx"\]/)
assert.match(demo, /from "@\/components\/ui\/smoke-headline-hero"/)
assert.match(demo, /min\(100svh, \d+px\)/)

// install safety
assert.match(src, /height = "100svh"/)
assert.doesNotMatch(src, /h-full|useRef<|useState</)
assert.match(src, /maxWidth: "none"/)
assert.match(src, /prefers-reduced-motion/)
assert.match(src, /IntersectionObserver/)
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("// #region shape"))
assert.doesNotMatch(css, /`|\$\{|@import|:root|body/)
for (const m of css.matchAll(/"(\.[\w-]+)/g)) assert.match(m[1], /^\.shh-/)
for (const name of ["hare", "whale", "tortoise"]) assert.ok(existsSync("dev/public/smoke-headline-hero/" + name + ".webp"), name)
for (const m of src.matchAll(/https?:\/\/[^"\s]+/g)) assert.equal(new URL(m[0]).host, "kedhar-components.pages.dev")

// the drawing itself, lifted out and run
const region = (name) => src.split("// #region " + name)[1].split("// #endregion")[0]
const js = stripTypeScriptTypes((region("shape") + region("letters")).replace(/^export /gm, ""))
const m = new Function("const N=10,K=5,M=12,Q=9;" + js + ";return {smokeLayout,onPage,smokeBars,skyline,coverBars,liftBars,writeHeadline,inkMesh,HAND}")()

for (const [W, H] of [[1440, 900], [1024, 768], [820, 900], [390, 844], [674, 420]]) {
  const l = m.smokeLayout(W, H)
  const [sx, sy] = m.onPage(l, 0.147, 0.578, 0.147)
  assert.ok(sx > l.pic[0] && sx < l.pic[0] + l.pic[2] && sy > l.pic[1] && sy < H, "source is on the picture")
  for (let t = 0; t < 40; t += 0.7) {
    for (const b of m.smokeBars(l, sx, sy, t, 1)) assert.ok(b.every(Number.isFinite) && b[1] >= b[0] && b[3] >= 0)
    assert.equal(m.skyline(l, t).length, 9)
  }
  // fully closed, the cover hides every point of the picture
  for (const bars of [m.coverBars(l, sx, sy, 3, 1, 5), m.liftBars(l, 1, 5)])
    for (let y = l.pic[1]; y <= l.pic[1] + l.pic[3]; y += 7)
      for (const x of [l.pic[0], l.pic[0] + l.pic[2] / 2, l.pic[0] + l.pic[2]])
        assert.ok(bars.some((b) => Math.hypot(x - Math.min(Math.max(x, b[0]), b[1]), y - b[2]) <= b[3] + 0.5), "gap at " + x + "," + y)
  // fully open, nothing of it is left on the picture
  for (const b of m.liftBars(l, 0, 5)) assert.ok(b[3] === 0 || b[1] + b[3] <= l.pic[0] || b[0] - b[3] >= l.pic[0] + l.pic[2])
  // the headline stays in its block
  for (const h of ["Kedhar\nwrites in\nsmoke", "then wakes\nthe page\nup", "One", "Élan 24"]) {
    const s = m.writeHeadline(h, l)
    for (const k of s.filter((k) => !k.tail)) for (const p of k.pts) assert.ok(p[0] > l.head[0] - W * 0.02 && p[0] < l.head[0] + l.head[2] + W * 0.01, h)
    assert.ok(m.inkMesh(s).every(Number.isFinite))
  }
}
for (const ch of "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,'!?-&:") assert.ok(m.HAND[ch], ch)
console.log("smoke-headline-hero: ok")
