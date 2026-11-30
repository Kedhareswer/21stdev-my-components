// Install-safety and orbit-placement checks for components/orbit-portrait-hero.
// Run: node tests/orbit-portrait-hero.test.mjs
import assert from "node:assert/strict"
import { checkHero, liftRegion } from "./_reel-hero.mjs"

const imgs = [...Array.from({ length: 9 }, (_, i) => "portrait-0" + (i + 1) + ".webp"), "face-01.webp", "face-02.webp", "face-03.webp"]
const { src, css } = checkHero("orbit-portrait-hero", { prefix: "oph", images: imgs })

const { place, SLOTS } = await liftRegion(src, "orbit")
// sweep the whole orbit at desktop and phone sizes: no portrait may ever touch the copy
const hit = (p, w, h, a, pad) => p.x < a.x + a.w + pad && p.x + w > a.x - pad && p.y < a.y + a.h + pad && p.y + h > a.y - pad
for (const [W, H, vertical] of [[1440, 900, false], [1024, 768, false], [390, 844, true]]) {
  const avoid = { x: -W * 0.3, y: -120, w: W * 0.6, h: 240 }
  for (let spin = 0; spin < 360; spin += 7)
    for (const s of SLOTS) {
      const w = 110 * s.s, h = w * 1.37
      const p = place(s.a + spin, W * 0.4, H * 0.37, w, h, avoid, 12, vertical)
      assert.ok(!hit(p, w, h, avoid, 11.9), "portrait clears the copy at " + W + "x" + H + " angle " + (s.a + spin))
    }
}
const angles = SLOTS.map((s) => s.a).sort((a, b) => a - b)
for (let i = 1; i < angles.length; i++) assert.ok(angles[i] - angles[i - 1] >= 38, "slots are spread at least 38 degrees apart")
assert.match(src, /const deg = slot\.a \+ spin\n/, "every portrait turns at the same rate, so the ring never collides with itself")
assert.match(src, /\["--d" as string\]: 1\.25 \+ i \* 0\.28/, "portraits pop in one by one after the copy")
assert.match(css, /\.oph-p-wrap:hover img\.oph-main[^{]*\{filter:none\}/, "hover brings a portrait to full colour")
assert.match(css, /\.oph-nav\{[^}]*margin:0 auto;width:fit-content/, "nav is centred without a transform the entrance would erase")
console.log("orbit-portrait-hero: ok")
