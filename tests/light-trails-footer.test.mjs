// Runnable check for components/light-trails-footer: where the trails start and
// land, plus the install-safety rules. Run: node tests/light-trails-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/light-trails-footer/", import.meta.url)
const read = (f) => readFileSync(new URL(f, dir), "utf8").replace(/\r\n/g, "\n")
const src = read("light-trails-footer.tsx")
const demo = read("demo.tsx")
const a = src.indexOf("// #region light")
const b = src.indexOf("// #endregion")
assert.ok(a > -1 && b > a, "region markers missing")
const T = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(a, b))))
const near = (x, y, m) => assert.ok(Math.abs(x - y) < 1e-6, m + ": " + x + " vs " + y)

// a trail leaves the letters narrow and is fully spread at the ledge
near(T.spread(0), 0, "spread top")
near(T.spread(1), 1, "spread bottom")
near(T.spread(-3), 0, "spread clamps")
assert.ok(T.spread(0.3) < 0.1 && T.spread(0.8) > 0.5, "narrow first, then a flare")

// easing gives the same result at any frame rate
let slow = 0
let fast = 0
for (let i = 0; i < 30; i++) slow = T.ease(slow, 1, 1 / 30, 0.24)
for (let i = 0; i < 120; i++) fast = T.ease(fast, 1, 1 / 120, 0.24)
near(slow, fast, "ease")

// 1 to 9 letters feeding 1 to 8 links
const at = (i) => 380 + i
for (let letters = 1; letters <= 9; letters++)
  for (let links = 1; links <= 8; links++) {
    const tag = letters + " letters, " + links + " links"
    const ink = Array.from({ length: letters }, (_, i) => [400 + i * 60, 450 + i * 60])
    const light = Array.from({ length: 640 }, (_, i) => (ink.some(([l, r]) => at(i) >= l && at(i) <= r) ? 1 : 0))
    const c = T.cuts(ink, links, light, at)
    assert.equal(c.length, links - 1, tag)
    assert.ok(c.every((v, i) => v > 400 && v < ink[letters - 1][1] && (!i || v > c[i - 1])), tag + ": borders in order, inside the word")
    const src = T.feet(light, at, [399, ...c, ink[letters - 1][1] + 1])
    assert.ok(src.length === links * 2 && src.every((v, i) => !i || v > src[i - 1]), tag + ": feet go forward")
    const fed = ink.map((_, i) => T.linkOf(i, letters, links))
    assert.ok(fed.every((v, i) => v >= 0 && v < links && (!i || v >= fed[i - 1])), tag + ": letters map in order")
    if (letters >= links) assert.equal(new Set(fed).size, links, tag + ": every link is fed")

    // each trail starts under its letters, lands on its column, and is found under the pointer
    const dst = T.lanes(Array.from({ length: links }, (_, j) => [40 + j * 150, 150]), 20)
    for (let j = 0; j < links; j++) {
      near(T.unspread(src[2 * j], 0, src, dst), src[2 * j], tag + ": foot")
      near(T.unspread(dst[2 * j + 1], 1, src, dst), src[2 * j + 1], tag + ": ledge")
      assert.equal(T.trailAt((src[2 * j] + src[2 * j + 1]) / 2, 0, src, dst, c), j, tag + ": pointer at the letters")
      assert.equal(T.trailAt(40 + j * 150 + 75, 1, src, dst, c), j, tag + ": pointer at the ledge")
    }
    assert.equal(T.trailAt(0, 1, src, dst, c), -1, tag + ": beside the light")
  }

// a trail fills its column less the gap; stacked links split theirs, still in order
assert.deepEqual(T.lanes([[0, 100], [100, 100]], 10), [5, 95, 105, 195])
assert.deepEqual(T.lanes([[0, 100], [0, 100], [100, 100], [100, 100]], 10), [5, 45, 55, 95, 105, 145, 155, 195])

// letter and light are one shape: the light starts from the letters' own row of ink on the baseline
assert.ok(/float foot=texture2D\(uInk/.test(src) && /col=mix\(col,mix\([^;]*pour,keep\),foot\*/.test(src), "the pour is cut from the letters' ink")
// and one movement: letter, trail and halo all read the same delay, so no line shows at the baseline
assert.equal((src.match(/1\.35\*way/g) || []).length, 3)
assert.ok(!/past\([^)]*,0\.\)/.test(src), "nothing changes ahead of the travelling light")
// a footer whose height is not a whole number of device pixels still reads the letters one to one
assert.ok(/uRes, cv\.width \/ s\.dpr, cv\.height \/ s\.dpr/.test(src), "drawn on the device pixel grid")

// install safety
const css = src.slice(src.indexOf("const CSS"), src.indexOf("const VERT"))
assert.ok(!/h-full|min-height:\s*100%/.test(src), "no percentage height on the root")
assert.ok(/height\?: number \| string/.test(src) && /height = "min\(100svh, 820px\)"/.test(src), "height prop with a definite default")
assert.ok(/\.ltf-light\{[^}]*max-width:none/.test(css), "canvas is safe from Preflight")
assert.ok(!/`|\$\{/.test(css), "no backticks or interpolation in CSS")
assert.ok(!/@import/.test(src) && !/(^|[,{\s"}])(body|:root|html)\s*\{/.test(css), "no imports or global resets")
assert.ok(!/var\(--color-/.test(src), "no host colours")
assert.ok(!/useRef</.test(src) && !/useState</.test(src) && !/ReturnType<|Record</.test(src), "written for the 21st tokenizer")
assert.ok(/prefers-reduced-motion/.test(css) && /still\.matches/.test(src), "reduced motion honoured")
assert.ok(/paintFlat\(cv, s\)/.test(src), "drawn without WebGL")
for (const s of ["cancelAnimationFrame", "io.disconnect", "ro.disconnect", "gl.deleteProgram"]) assert.ok(src.includes(s), "cleans up: " + s)
assert.ok(/onPointerMove=\{\(e\) => ask\(pick/.test(src), "trails answer the pointer")
assert.ok(/focus-visible/.test(css) && /onFocus/.test(src), "keyboard reaches the light")
assert.ok(!/href="#"/.test(src), "no dead links")
assert.ok(/role="img" aria-label=\{word\}/.test(src), "word is named")

// demo
assert.ok(/from "@\/components\/ui\/light-trails-footer"/.test(demo))
assert.ok(/height="min\(100svh, \d+px\)"/.test(demo) && /width: "100%"/.test(demo), "definite frame")
console.log("light-trails-footer: ok")
