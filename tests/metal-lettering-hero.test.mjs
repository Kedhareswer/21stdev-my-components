import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const read = (p) => readFileSync(new URL("../components/metal-lettering-hero/" + p, import.meta.url), "utf8")
const src = read("metal-lettering-hero.tsx")
const css = src.match(/const CSS = `([\s\S]*?)`/)[1]

const region = src.split("// #region layout")[1].split("// #endregion")[0]
const { fitBox, rng, scatter, settle } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(region)))

test("installs on its own: no assets, no packages, no network", () => {
  const imports = [...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1])
  assert.deepEqual([...new Set(imports)], ["react"])
  assert.doesNotMatch(src, /https?:\/\//)
  for (const f of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/metal-lettering-hero/" + f, import.meta.url)), f)
  assert.match(read("demo.tsx"), /@\/components\/ui\/metal-lettering-hero/)
})

test("root has a definite height and scoped styles", () => {
  assert.match(src, /height = "100svh"/)
  assert.doesNotMatch(src, /className="[^"]*\bh-full\b/)
  assert.doesNotMatch(css, /@import|(^|\})\s*(\*|body|html|:root)\s*[{,]/)
  for (const [, sel] of css.matchAll(/(?:^|[{}])\s*(\.[\w-]+)[^{}]*\{/g)) assert.match(sel, /^\.mlh-/)
})

test("source stays friendly to the 21st build", () => {
  assert.doesNotMatch(src, /useRef<|useState<|ReturnType<|Record</)
  assert.doesNotMatch(css, /\$\{/)
})

test("works without a mouse, without motion and without WebGL", () => {
  assert.match(src, /prefers-reduced-motion/)
  assert.match(src, /ArrowRight/)
  assert.match(src, /pointerdown/)
  assert.match(src, /setMode\(made \? "metal" : "flat"\)/)
  assert.match(src, /webglcontextlost/)
})

test("fitBox centres the ink and never overflows its frame", () => {
  for (const [w, h] of [[1256, 590], [340, 600], [500, 90]]) {
    const box = [-23, -38, 1587, 476], f = fitBox(box, 10, 20, w, h)
    const l = f.x + box[0] * f.s, t = f.y + box[1] * f.s, r = l + box[2] * f.s, b = t + box[3] * f.s
    assert.ok(l >= 10 - 1e-6 && t >= 20 - 1e-6 && r <= 10 + w + 1e-6 && b <= 20 + h + 1e-6)
    assert.ok(Math.abs(l - 10 - (10 + w - r)) < 1e-6)
  }
  assert.equal(fitBox([0, 0, 10, 10], 0, 0, -5, 10).s, 0)
})

test("stars keep apart and stay off the copy, the same on every visit", () => {
  const keep = [[0, 600, 500, 900]], a = scatter(50, 1440, 900, 60, keep, rng(7))
  assert.ok(a.length > 40)
  assert.deepEqual(a, scatter(50, 1440, 900, 60, keep, rng(7)))
  a.forEach(([x, y], i) => {
    assert.ok(!(x < 500 && y > 600))
    a.slice(i + 1).forEach((p) => assert.ok(Math.hypot(p[0] - x, p[1] - y) >= 60))
  })
})

test("a strike settles back to nothing", () => {
  let v = 1.72, t = 0
  while (v > 0 && t < 60) { const n = settle(v, 0.05); assert.ok(n < v); v = n; t += 0.05 }
  assert.ok(t > 6 && t < 16, "took " + t)
})
