import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const read = (p) => readFileSync(at("components/filmstrip-hover-list/" + p), "utf8")
const src = read("filmstrip-hover-list.tsx")
const css = src.match(/const CSS = `([\s\S]*?)`/)[1]
const region = src.split("// #region logic")[1].split("// #endregion")[0]
const L = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(region)))

test("installs on its own: React only, definite height, scoped styles", () => {
  assert.deepEqual([...new Set([...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1]))], ["react"])
  assert.match(src, /height = "100svh"/)
  assert.doesNotMatch(src, /\bh-full\b|useRef<|useState<|ReturnType<|Record</)
  assert.doesNotMatch(css, /@import|\$\{|(^|\})\s*(\*|body|html|:root)\s*[{,]/)
  assert.match(css, /max-width:none/)
  assert.match(read("demo.tsx"), /@\/components\/ui\/filmstrip-hover-list/)
})

test("every picture and the cover exist", () => {
  const sets = [...src.matchAll(/pictures: set\("(\w+)"/g)].map((m) => m[1])
  assert.equal(sets.length, 7)
  for (const s of sets) for (let i = 1; i <= 6; i++) assert.ok(existsSync(at("dev/public/filmstrip-hover-list/" + s + "-" + i + ".webp")), s + i)
  for (const f of ["cover.png", "thumb.webp"]) assert.ok(existsSync(at("media/filmstrip-hover-list/" + f)), f)
})

test("touch, keyboard and reduced motion are handled", () => {
  for (const k of ["touch-action:pan-y", "ArrowDown", "ArrowRight", "Escape", "aria-expanded", "prefers-reduced-motion", "pointercancel"]) assert.ok(src.includes(k), k)
  assert.doesNotMatch(src, /addEventListener\("(wheel|touchmove)"/)
})

test("rows always fill the same height", () => {
  for (let p = 0; p <= 6; p += 0.23) {
    const last = L.rowY(6, p, 10, 60, 300) + L.mix(60, 300, L.weight(6, p)) / 2
    assert.ok(Math.abs(last - (10 + 6 * 60 + 300)) < 1e-9)
  }
})

test("the row under the pointer stays under it once it opens", () => {
  for (let active = 0; active < 7; active++)
    for (let y = 0; y < 700; y += 3) {
      const next = L.rowAt(y, active, 7, 10, 60, 300)
      assert.equal(L.rowAt(y, next, 7, 10, 60, 300), next, y + " from " + active)
    }
})

test("the strip rests on the centre of the active row", () => {
  for (let i = 0; i < 7; i++) assert.equal(L.stripY(i, 7, 10, 60, 300), L.rowY(i, i, 10, 60, 300))
})

test("the travel settles at any frame rate", () => {
  for (const dt of [1 / 144, 1 / 60, 0.05]) {
    let x = 0, v = 0
    for (let t = 0; t < 1.6; t += dt) [x, v] = L.glide(x, v, 6, 7.5, dt)
    assert.ok(Math.abs(x - 6) < 0.01, dt + ": " + x)
  }
})

test("the gallery opens fully and stays open", () => {
  for (const dt of [1 / 144, 1 / 60, 0.05]) {
    let o = 0
    for (let t = 0; t < 1.2; t += dt) o = L.unfold(o, 1, dt)
    for (let k = 0; k < 9; k++) assert.equal((o = L.unfold(o, 1, dt)), 1)
    for (let t = 0; t < 1.2; t += dt) o = L.unfold(o, 0, dt)
    for (let k = 0; k < 9; k++) assert.equal((o = L.unfold(o, 0, dt)), 0)
  }
})

const lum = (rgb) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const nums = (c) => c.match(/\d+/g).map(Number)
const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)

test("names read on their colour, dimmed ones too", () => {
  const dim = Number(src.match(/const DIM = ([\d.]+)/)[1])
  const pairs = [...src.matchAll(/field: "(#\w{6})", ink: "(#\w{6})"/g)].map((m) => [L.toLab(m[1]), L.toLab(m[2])])
  assert.equal(pairs.length, 7)
  for (const [f, k] of pairs) {
    const F = nums(L.css(f)), K = nums(L.css(k))
    assert.ok(ratio(F, K) >= 4.5, "active " + F + " " + ratio(F, K).toFixed(2))
    assert.ok(ratio(F, F.map((v, i) => v + (K[i] - v) * dim)) >= 3, "dim " + F + " " + ratio(F, F.map((v, i) => v + (K[i] - v) * dim)).toFixed(2))
  }
})
