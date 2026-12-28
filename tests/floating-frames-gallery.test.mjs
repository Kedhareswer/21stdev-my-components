// Install-safety and layout checks for components/floating-frames-gallery.
// Run: node tests/floating-frames-gallery.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "floating-frames-gallery"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf('].join("\\n")', src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}": ["./components/${slug}/${slug}.tsx"]`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /height="min\(100svh, 900px\)"/, "the demo never scrolls its preview frame")
assert.doesNotMatch(src + demo, /\bh-full\b/)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/[" ,}]\.([a-z-]+)/g)) assert.match(sel[1], /^ffg-/, "unscoped selector ." + sel[1])
assert.match(src, /maxWidth: "none"/)
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/)
assert.match(css, /overflow:clip/, "focusing a button must never scroll the scene inside its own box")
assert.match(src, /new IntersectionObserver/)
assert.match(src, /webglcontextlost/)
// the hand is wind and a grip: only how far it moved reaches the scene, never a light, a tilt or a hover effect
assert.match(src, /s\.wind\(at\.x, at\.y, at\.x - was\.x, at\.y - was\.y\)/)
assert.doesNotMatch(src, /uMouse|uPointer|uLight|radial-gradient|\bhover\(/)
assert.match(css, /touch-action:pan-y/, "a finger moving up or down still scrolls the page")
assert.match(src, /onPointerCancel=\{onUp\}/)
assert.match(src, /swallow\.current\) e\.stopPropagation/, "a drag is not a click")
assert.match(src, /JSON\.stringify\(pictures/, "an inline pictures array must not restart the gallery on every render")
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)].map((m) => m[1] + "/" + m[2])
assert.equal(new Set(used).size, used.length, "no image twice")
assert.deepEqual(used.map((u) => u.split("/")[1]).sort(), readdirSync(at(`dev/public/${slug}/`)).sort(), "every image exists and none is left over")
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

const region = src.match(/\/\/ #region plan\n([\s\S]*?)\/\/ #endregion/)[1].replace(/export /g, "")
const { plan, openRect, flight, life, LIFE, FRAMES, gap, room, fits, aim } = new Function(
  stripTypeScriptTypes(region) + "\nreturn { plan, openRect, flight, life, LIFE, FRAMES, gap, room, fits, aim }",
)()

const box = (r) => [r.x - r.w / 2, r.y - r.h / 2, r.x + r.w / 2, r.y + r.h / 2]
const inside = (a, x, y) => {
  // point inside a frame's real outline, so an oval and its neighbour may share a corner
  const u = Math.abs(x - a.x) / (a.w / 2), v = Math.abs(y - a.y) / (a.h / 2)
  return a.kind === "oval" ? u * u + v * v < 0.96 : a.kind === "diamond" ? u + v < 0.98 : u < 0.98 && v < 0.98
}
for (const [w, h] of [[1440, 720], [1440, 900], [1280, 720], [1920, 1080], [1024, 720], [784, 660], [674, 420], [390, 720], [390, 844], [768, 1024]]) {
  const P = plan(w, h, 16)
  const where = w + "x" + h
  assert.equal(P.slots.length, P.tall ? 9 : 16)
  assert.equal(plan(w, h, 3).slots.length, 3, "fewer pictures leave no empty frame")
  for (const s of P.slots) {
    const [l, t, r, b] = box(s)
    assert.ok(l > 0 && t > 0 && r < w && b < h, where + ": frame " + s.i + " is on the stage")
    for (const o of P.slots)
      if (o !== s)
        for (let i = 0; i <= 12; i++)
          for (let j = 0; j <= 12; j++) {
            const x = l + ((r - l) * i) / 12, y = t + ((b - t) * j) / 12
            assert.ok(!(inside(s, x, y) && inside(o, x, y)), where + ": frames " + s.i + " and " + o.i + " touch")
          }
    const big = openRect(s, w, h)
    const [ol, ot, or, ob] = box(big)
    assert.ok(ol >= 0 && ot >= 0 && or <= w && ob <= h, where + ": opened frame " + s.i + " fits")
    assert.ok(Math.abs(big.w / big.h - s.w / s.h) < 1e-6, "never stretched")
    assert.ok(big.h > s.h * 1.15, where + ": opening makes it larger")
  }
  // no page flies across the headline
  const lines = P.lines
  if (!P.tall)
    for (const s of [...P.slots.slice(1), ...P.leaves])
      for (let e = 0; e <= 1; e += 0.02) {
        const p = flight(P.stack, s, e), g = 0.42 + 0.5 * e, half = [(s.w * g) / 2, (s.h * g) / 2]
        for (const [l, t, r, b] of lines)
          assert.ok(p.x + half[0] < l || p.x - half[0] > r || p.y + half[1] < t || p.y - half[1] > b, where + ": page " + (s.i ?? s.art) + " crosses the headline at " + e.toFixed(2) + " line " + [l, t, r, b].map(Math.round))
      }
}

// throwing: a page lands on the picture it is aimed at, trades only where the crop survives, or goes home
{
  const { slots, lines } = plan(1440, 810, 16)
  const by = (i) => slots.find((s) => s.i === i)
  const to = (own, x, y) => aim(slots, by(own), x, y, 46).i
  for (const s of slots) if (fits(by(1), s)) assert.equal(to(1, s.x, s.y), s.i, "aimed at " + s.i)
  assert.equal(to(1, by(11).x, by(11).y), 1, "an upright picture does not go in the long panel")
  assert.equal(to(11, by(1).x, by(1).y), 11, "nor the panel's picture in an upright frame")
  assert.equal(to(1, 250, 200), 1, "thrown at the headline it goes home")
  assert.equal(to(1, 5000, -900), 1, "thrown off the stage it goes home")
  for (const s of slots) assert.ok(fits(s, s) && room(s, lines) > 0, "frame " + s.i + " can swing without reaching the words")
  for (const a of slots) for (const b of slots) if (a.x < b.x) assert.ok(gap(a, b) > -6, "neighbours start apart")
}

// a frame's life only moves forward, and in order
let was = life(-1)
for (let t = 0; t < LIFE + 1; t += 0.02) {
  const l = life(t)
  for (const k in l) assert.ok(l[k] >= was[k] - 1e-9 && l[k] <= 1)
  assert.ok(l.frame === 0 || l.fly > 0.99, "no frame before the page has arrived")
  assert.ok(l.drip === 0 || l.frame > 0.8, "no drip before the paint reaches the bottom")
  was = l
}
assert.deepEqual(life(LIFE), { fly: 1, paint: 1, thread: 1, frame: 1, drip: 1 })
assert.ok(Object.values(FRAMES).every((f) => f.w < f.h))

console.log(slug + ": ok")
