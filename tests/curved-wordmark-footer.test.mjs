// Runnable check for components/curved-wordmark-footer: the word layout and the
// rise, plus the install-safety rules. Run: node tests/curved-wordmark-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/curved-wordmark-footer/", import.meta.url)
const read = (f) => readFileSync(new URL(f, dir), "utf8").replace(/\r\n/g, "\n")
const src = read("curved-wordmark-footer.tsx")
const demo = read("demo.tsx")
const a = src.indexOf("// #region curve")
const b = src.indexOf("// #endregion")
assert.ok(a > -1 && b > a, "region markers missing")
const T = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(a, b))))

// block letters: straight sides, so every distance can be checked by hand
const slab = (w, stem) => ({ l: Array(49).fill(0.05), r: Array(49).fill(0.05 + w), stem })
const make = (n) => Array.from({ length: n }, (_, i) => ({ ch: "ABCDEFGHI"[i], light: slab(0.8, 0.15), bold: slab(0.9, 0.24) }))

for (const w of [390, 784, 1440, 1920])
  for (const n of [4, 6, 7, 9]) {
    const { letters: p, stretch } = T.setWord(make(n), w)
    const tag = w + "px, " + n + " letters"
    assert.equal(p.length, n)
    assert.ok(p.every((q) => [q.x, q.height, q.tan, q.weight, q.left, q.right].every(Number.isFinite)) && stretch > 0, tag + ": finite")
    for (let i = 0; i < n; i++) {
      const q = p[n - 1 - i]
      // not exact: the first letter is aligned by its top corner, the last one by its widest ink
      assert.ok(Math.abs(p[i].height - q.height) < w * 0.025, tag + ": mirrored heights")
      assert.ok(p[i].height > T.sink(w), tag + ": every letter shows above the edge")
      assert.ok(p[i].weight >= 400 && p[i].weight <= 700, tag + ": weight in range")
      if (i && i <= (n - 1) / 2) assert.ok(p[i].height <= p[i - 1].height, tag + ": falls towards the middle")
      if (i) assert.ok(p[i].x > p[i - 1].x, tag + ": in reading order")
    }
    assert.ok(p[0].tan > 0.4 && p[n - 1].tan < -0.4, tag + ": both sides lean inwards")
  }

for (let w = 320; w <= 3840; w += 20)
  assert.ok(T.capMax(w) * 0.95 - T.sink(w) < Math.max(118, 0.184 * w), "the word fits its box at " + w)
assert.deepEqual(T.setWord([], 1000).letters, [])

// the rise: outer pair first, middle last, and a long word does not take longer
assert.equal(T.delayOf(0, 7), 0)
assert.equal(T.delayOf(6, 7), 0)
assert.ok(T.delayOf(3, 7) > T.delayOf(2, 7) && T.delayOf(2, 7) === T.delayOf(4, 7))
assert.ok(T.delayOf(4, 9) <= 0.2701)

// nothing moves by surprise: no pointer effect, no frame loop, no late font swap, no replay
assert.ok(!/pointermove|requestAnimationFrame|loadingdone/.test(src), "the word stays still once it has risen")
assert.ok(/display=block/.test(src) && /data-face='plain'/.test(src), "the face is chosen once")
assert.ok(/\.cwf-word\{[^}]*height:max\(118px,18\.4cqw\)/.test(src), "the word has its box before it is drawn")
assert.ok(!/<nav|<img/.test(src + demo), "only the headline, the line and the word")

// install safety
const css = src.slice(src.indexOf("const CSS"), src.indexOf("const useIso"))
assert.ok(!/h-full|min-height:\s*100%/.test(src), "no percentage height on the root")
assert.ok(/height\?: number \| string/.test(src) && /height = "min\(100svh, 760px\)"/.test(src), "height prop with a definite default")
assert.ok(/\.cwf-root\{[^}]*width:100%/.test(css.replace(/" \+\n\s*"/g, "")), "root is as wide as its parent")
assert.ok(!/`|\$\{/.test(css), "no backticks or interpolation in CSS")
assert.ok(!/@import/.test(src) && !/(^|[,{\s"])(body|:root|html)\s*\{/.test(css), "no imports or global resets")
assert.equal((css.match(/container-type/g) || []).length, 1, "one container only")
assert.ok(!/var\(--color-/.test(src), "no host colours")
assert.ok(!/useRef</.test(src) && !/useState</.test(src), "refs written for the 21st tokenizer")
assert.ok(/prefers-reduced-motion/.test(css) && /\.cwf-word canvas,[^}]*transition:none/.test(css), "reduced motion honoured")
for (const s of ["clearTimeout", "size.disconnect", "view.disconnect"]) assert.ok(src.includes(s), "cleans up: " + s)
assert.ok(/role="img"/.test(src), "word is named")
assert.ok(!/href="#"/.test(src), "no dead links")
assert.ok(src.includes("© 2027 Kedhareswer Naidu"))

// demo
assert.ok(/from "@\/components\/ui\/curved-wordmark-footer"/.test(demo))
assert.ok(/height="calc\(min\(100svh, \d+px\) - 56px\)"/.test(demo), "definite frame height")
assert.ok(/width: "100%"/.test(demo), "the wrapper keeps its width inside a centring flex parent")
console.log("curved-wordmark-footer: ok")
