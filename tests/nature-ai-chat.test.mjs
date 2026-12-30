import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const read = (p) => readFileSync(new URL("../components/nature-ai-chat/" + p, import.meta.url), "utf8")
const src = read("nature-ai-chat.tsx")
const css = src.match(/const CSS = `([\s\S]*?)`/)[1]
const region = src.split("// #region logic")[1].split("// #endregion")[0]
const { flutter, ripple, dent, slump, gustAt, GRAVITY } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(region) + "\nexport { flutter, ripple, dent, slump, gustAt, GRAVITY }"))

test("installs on its own: no assets, no packages, no network", () => {
  assert.deepEqual([...new Set([...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1]))], ["react"])
  assert.doesNotMatch(src, /https?:\/\//)
  for (const f of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/nature-ai-chat/" + f, import.meta.url)), f)
  assert.match(read("demo.tsx"), /@\/components\/ui\/nature-ai-chat/)
})

test("definite height, scoped styles, source the 21st build can read", () => {
  assert.match(src, /height = "100svh"/)
  assert.doesNotMatch(css, /@import|(^|\})\s*(\*|body|html|:root)\s*[{,]|\$\{/)
  for (const [, sel] of css.matchAll(/(?:^|[{}])\s*(\.[\w-]+)[^{}]*\{/g)) assert.match(sel, /^\.nac-/)
  assert.doesNotMatch(src, /useRef<|useState<|ReturnType<|Record</)
})

test("a real chat: labelled, keyboard switch, stoppable, quiet without motion", () => {
  for (const k of ['role="radiogroup"', "aria-checked", "ArrowRight", 'aria-label="Message"', "shiftKey", "isComposing", '"Stop"', 'role="status"', "prefers-reduced-motion", "IntersectionObserver"]) assert.ok(src.includes(k), k)
})

test("a leaf falls slower than a stone, glides to both sides and never speeds away", () => {
  const o = { vx: 0, vy: 0, a: 0.6, va: 0 }
  let x = 0, y = 0, left = 0, right = 0
  for (let i = 0; i < 480; i++) { flutter(o, 0, 0, GRAVITY, 13, 1 / 120); x += o.vx / 120; y += o.vy / 120; if (o.vx < -4) left++; if (o.vx > 4) right++; assert.ok(Math.hypot(o.vx, o.vy) < 500) }
  assert.ok(left > 10 && right > 10, left + " " + right)
  assert.ok(y > 150 && y < (GRAVITY * 16) / 8, String(y))
})

test("the fall is the same at 60 and 120 steps a second", () => {
  const fall = (n) => { const o = { vx: 0, vy: 0, a: 0.4, va: 0 }; let y = 0; for (let i = 0; i < 2 * n; i++) { flutter(o, 0, 0, GRAVITY, 13, 1 / n); y += o.vy / n } return y }
  assert.ok(Math.abs(fall(120) / fall(240) - 1) < 0.12, fall(120) + " " + fall(240))
})

test("a wave crosses, comes back off the far side and dies away", () => {
  const y = new Float32Array(144), v = new Float32Array(144)
  const run = (s, push = 0) => { for (let i = 0; i < s * 240; i++) { const t = i / 240; if (t < push) y[0] = 20 * Math.sin((Math.PI * t) / push) ** 2; ripple(y, v, 150, 6, 0.9, 1 / 240) } }
  const crest = () => y.indexOf(Math.max(...y))
  run(0.5, 0.42)
  const early = crest()
  run(0.35)
  const later = crest()
  assert.ok(later > early + 35, early + " " + later)
  run(0.75)
  assert.ok(crest() < 143, "it has turned round: " + crest())
  run(8)
  assert.ok(Math.max(...y.map(Math.abs)) < 6)
})

test("a drop moves water aside without adding any", () => {
  let sum = 0
  for (let i = -30; i <= 30; i++) sum += dent(i, 5)
  assert.ok(Math.abs(sum) < 0.01)
})

test("snow that slides is not lost, and ends no steeper than it can lie", () => {
  const d = new Float32Array(40); d[20] = 60
  for (let i = 0; i < 4000; i++) slump(d, 3)
  assert.ok(Math.abs(d.reduce((a, b) => a + b) - 60) < 0.01)
  for (let i = 0; i < 39; i++) assert.ok(Math.abs(d[i] - d[i + 1]) < 3.1)
})

test("the gust arrives, holds and lets go", () => {
  assert.equal(gustAt(-0.1), 0)
  assert.ok(gustAt(0.3) > 0.95 && gustAt(2.2) < 0.03)
})
