import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const read = (p) => readFileSync(new URL("../components/airbrush-gradient-hero/" + p, import.meta.url), "utf8")
const src = read("airbrush-gradient-hero.tsx")
const css = src.match(/const CSS = `([\s\S]*?)`/)[1]
const region = (n) => src.split("// #region " + n)[1].split("// #endregion")[0]
const code = region("car") + region("stage") + region("wind") + "\nexport { stageFor, makeAir, blow, stepAir, outline }"
const { stageFor, makeAir, blow, stepAir, outline } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(code)))

test("installs on its own: no packages, no images, one font", () => {
  assert.deepEqual([...new Set([...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1]))], ["react"])
  for (const [url] of src.matchAll(/https?:\/\/[^"]+/g)) assert.match(url, /^https:\/\/fonts\.googleapis\.com\//)
  for (const f of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/airbrush-gradient-hero/" + f, import.meta.url)), f)
  assert.match(read("demo.tsx"), /@\/components\/ui\/airbrush-gradient-hero/)
})

test("root has a definite height and scoped styles", () => {
  assert.match(src, /height = "100svh"/)
  assert.doesNotMatch(src, /className="[^"]*\bh-full\b/)
  assert.doesNotMatch(css, /@import|\$\{|(^|\})\s*(\*|body|html|:root)\s*[{,]/)
  for (const [, sel] of css.matchAll(/(?:^|[{}])\s*(\.[\w-]+)[^{}]*\{/g)) assert.match(sel, /^\.agh(-|$)/)
  assert.match(css, /max-width: none/)
})

test("source stays friendly to the 21st build", () => assert.doesNotMatch(src, /useRef<|useState<|ReturnType<|Record</))

test("works without motion and without WebGL", () => {
  assert.match(src, /prefers-reduced-motion/)
  assert.match(src, /webglcontextlost/)
  assert.match(src, /setFlat\(true\)/)
})

test("the car stands between the headline and the copy at every size", () => {
  for (const [w, h, low, words] of [[1440, 900, 800, 180], [390, 844, 680, 215], [674, 420, 325, 110], [1920, 1080, 960, 230]]) {
    const s = stageFor(w, h, low, words)
    const roof = Math.max(...outline().filter(([x]) => s.nose + x * s.k * s.sx <= w).map(([, y]) => y))
    assert.ok(s.ground < low, "road above the copy")
    assert.ok(s.ground - roof * s.k > words, "roof under the headline " + w)
    assert.ok(s.nose > 0 && s.nose < w * 0.6, "nose in view")
  }
})

test("the dust flies when pushed, stays in bounds and settles", () => {
  const air = makeAir(20, 12)
  stepAir(air, 0.016)
  assert.ok(air.d.every((v) => v === 0))
  blow(air, 50, 500, 300, 9000, 0, 120, 0)
  for (let i = 0; i < 20; i++) stepAir(air, 0.016)
  const top = Math.max(...air.d)
  assert.ok(top > 20 && top <= 150)
  for (let i = 0; i < 1500; i++) stepAir(air, 0.016)
  assert.ok(air.d.every((v) => v === 0) && !air.live)
})
