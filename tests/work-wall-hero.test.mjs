// Install-safety and wall-layout checks for components/work-wall-hero.
// Run: node tests/work-wall-hero.test.mjs
import assert from "node:assert/strict"
import { checkHero, liftRegion } from "./_reel-hero.mjs"

const imgs = [...Array.from({ length: 7 }, (_, i) => "art-0" + (i + 1) + ".webp"), ...Array.from({ length: 11 }, (_, i) => "shot-" + String(i + 1).padStart(2, "0") + ".webp")]
const { src, css } = checkHero("work-wall-hero", { prefix: "wwh", images: imgs })

const { layout } = await liftRegion(src, "wall")
const widths = [100, 140, 100, 140, 120]
const a0 = layout(widths, 500, 10, 0)
for (let i = 1; i < a0.length; i++) {
  const d = (a0[i] - a0[i - 1]) * 500
  if (d > 0) assert.ok(Math.abs(d - ((widths[i] + widths[i - 1]) / 2 + 10)) < 1e-6, "neighbours sit one half-width + gap + half-width apart along the arc")
}
const total = widths.reduce((a, b) => a + b + 10, 0)
const a1 = layout(widths, 500, 10, total / 500)
a0.forEach((a, i) => assert.ok(Math.abs(a - a1[i]) < 1e-9, "a full turn of the strip lands every card back where it was (the wall loops)"))
assert.ok(a0.every((a) => a >= -Math.PI && a < Math.PI), "angles are wrapped into one turn")
assert.match(css, /\.wwh-world\{[^}]*transform-style:preserve-3d/, "the wall is laid out in real 3D")
assert.doesNotMatch(src, /scale\(/, "no scale() on images (it pixelates); cards are laid out at their size")
assert.match(src, /setPointerCapture/, "drag spins the wall")
assert.match(src, /const unfold = /, "the wall unfolds from the centre on load")
assert.match(src, /visibilitychange/, "resumes when the tab comes back")
console.log("work-wall-hero: ok")
