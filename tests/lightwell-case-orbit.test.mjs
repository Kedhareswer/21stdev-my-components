// Install-safety and ring-geometry checks for components/lightwell-case-orbit.
// Run: node tests/lightwell-case-orbit.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"
import { checkComponent } from "./_component-safety.mjs"

const slug = "lightwell-case-orbit"
const P = "kc"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const raw = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const readme = readFileSync(new URL("README.md", dir), "utf8")
// The stage defines its own palette and sizes; those are the only custom properties it may read.
const vars = [...new Set([...raw.matchAll(/(--kc-[a-z]+)/g)].map((m) => m[1]))]
const { src, demo, css } = checkComponent(slug, { prefix: P + "-", imports: ["react"], vars })

// --- install safety and contract -------------------------------------------
for (const v of vars) assert.ok(new RegExp(v + "[:\"]|\"" + v + "\"").test(raw), "custom property " + v + " is set by the component itself")
assert.match(css, /\.kc-root\{[^}]*overflow:hidden/, "nothing it moves can stretch the host page")
assert.doesNotMatch(css, /will-change:transform/, "scaled cards are not rasterised once at one size")
assert.doesNotMatch(src, /\.style\.display/, "nothing swaps display mid-motion")
assert.match(src, /removeEventListener\("wheel"/, "the wheel listener is removed")
assert.match(src, /addEventListener\("wheel", onWheel, \{ passive: false \}\)/, "the wheel turns the ring instead of the page")
assert.match(src, /if \(s\.open >= 0\) return\n\s*e\.preventDefault\(\)/, "an open case gives the wheel back to the page")
assert.match(src, /IntersectionObserver/, "the loop sleeps off-screen")
assert.match(src, /aria-roledescription="carousel"/, "announced as a carousel")
assert.match(src, /aria-label=\{c\.client \+ ", " \+ c\.head \+ ": open case study"\}/, "every card is a named button")
assert.match(src, /kc-sr/, "count-up numbers keep their final value for screen readers")
assert.match(src, /email = "kedhareswer\.12110626@gmail\.com"/, "contact is Kedhareswer's own address")
assert.doesNotMatch(raw + demo + readme, /Heyday|Kiln|Halo Audio|Lisbon|framer/i, "no names from the reference")
for (let i = 1; i <= 14; i++) assert.ok(raw.includes('client: "Client ' + i + '"'), "placeholder Client " + i)
// The demo passes inlined photos and a px height that fits 21st's preview.
assert.match(demo, /height=\{720\}/, "demo uses a px height")
assert.equal((demo.match(/data:image\/webp;base64,/g) || []).length, 14, "fourteen inlined photos")
assert.ok(src.length < 60_000, "component stays lean: " + src.length)

// --- the ring ----------------------------------------------------------------
const start = src.indexOf("// #region maths"), end = src.indexOf("// #endregion", start)
const M = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end)) + "\nexport { wrap, spiralD, snapTo, spiral, ringAt, span }"))

// spiralD: 0 for the active card, the leaving card in [-1, 0), the rest in (0, N-1)
assert.equal(M.spiralD(3, 3, 14), 0)
assert.equal(M.spiralD(4, 3, 14), 1)
assert.ok(Math.abs(M.spiralD(2, 2.5, 14) + 0.5) < 1e-9, "the card just passed is leaving")
for (let pos = -3; pos < 30; pos += 0.37) for (let i = 0; i < 14; i++) { const d = M.spiralD(i, pos, 14); assert.ok(d >= -1 && d <= 13, "d in range: " + d) }

// snapTo commits in the direction of travel after a small nudge, and never jumps two cards
assert.equal(M.snapTo(2.2, 1), 3)
assert.equal(M.snapTo(2.05, 1), 2)
assert.equal(M.snapTo(2.8, -1), 2)
assert.equal(M.snapTo(2.95, -1), 3)

// the active card is the largest and fully opaque; it sits upper-left of the light
const a = M.spiral(0, 14)
assert.ok(Math.abs(a.s - 1) < 1e-9 && a.o > 0.99, "active card at scale 1, opaque")
assert.ok(a.x < 0 && a.y < 0, "active card upper-left of the light")
for (let d = 0.5; d < 13; d += 0.25) assert.ok(M.spiral(d, 14).s < 1, "nothing on the ring outgrows the active card (d=" + d + ")")
// the near side of the ring (lower left) is bigger than the far side (upper right)
const near = M.spiral(2, 14), far = M.spiral(5.5, 14)
assert.ok(near.x < 0 && near.y > 0 && far.x > 0, "d=2 lower left, d=5.5 on the right")
assert.ok(near.s > far.s * 1.3, "perspective: near " + near.s.toFixed(2) + " vs far " + far.s.toFixed(2))
// the tail winds back into the light and vanishes, so a new card always comes out of it
assert.ok(M.spiral(9.5, 14).o === 0 && M.spiral(12, 14).o === 0, "the tail is hidden")
assert.ok(Math.hypot(M.spiral(8.6, 14).x, M.spiral(8.6, 14).y) < Math.hypot(near.x, near.y) * 0.6, "the tail is drawn in towards the light")
// the leaving card keeps going outward, grows and fades to nothing
const l1 = M.spiral(-0.4, 14), l2 = M.spiral(-0.9, 14)
assert.ok(Math.hypot(l2.x, l2.y) > Math.hypot(l1.x, l1.y) && Math.hypot(l1.x, l1.y) > Math.hypot(a.x, a.y), "leaving card flies outward")
assert.ok(l2.s > l1.s && l1.s > 1, "and grows")
assert.ok(l2.o < l1.o && M.spiral(-0.86, 14).o === 0, "and fades out")
// continuity: no pose jumps as a card moves along the ring
for (let d = -0.99; d < 12.9; d += 0.01) {
  const p = M.spiral(d, 14), q = M.spiral(d + 0.01, 14)
  assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 0.03 && Math.abs(p.s - q.s) < 0.04 && Math.abs(p.o - q.o) < 0.04, "smooth at d=" + d.toFixed(2))
}
// short lists still close the ring
for (const n of [4, 6, 9]) { assert.ok(M.span(n) <= n - 0.6, "span fits " + n + " cards"); assert.ok(M.spiral(n - 1.01, n).o >= 0 && M.spiral(0, n).o > 0.99) }

console.log("lightwell-case-orbit: ok")
