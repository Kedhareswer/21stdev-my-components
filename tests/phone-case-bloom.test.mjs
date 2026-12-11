// Install-safety, copy and timeline checks for components/phone-case-bloom.
// Run: node tests/phone-case-bloom.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { checkComponent, liftRegion } from "./_component-safety.mjs"

const slug = "phone-case-bloom"
const { src, demo, css } = checkComponent(slug, {
  prefix: "pcb-",
  imports: ["react"],
  vars: ["--cx", "--cy", "--la", "--body", "--edge", "--hole", "--s"],
  minRules: 30,
})
const readme = readFileSync(new URL("../components/" + slug + "/README.md", import.meta.url), "utf8")

// ---------- install safety beyond the shared checks ----------
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function PhoneCaseBloom\(/, "default export")
assert.match(demo, /from "@\/components\/ui\/phone-case-bloom"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /height,\s*background: "#060606",\s*color: "#f2efe8"/, "root carries its height and a fixed palette inline")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette never comes from the host")
assert.doesNotMatch(src, /<img|<link|@font-face|url\(/, "no images, fonts or remote art: the cases are drawn in code")
assert.match(css, /\.pcb-art\{[^}]*max-width:none/, "case art overrides Preflight's max-width")
assert.match(css, /container-type:size/, "sized in container units, no layout reads")
assert.match(src, /new IntersectionObserver/, "the loop sleeps off-screen")
assert.match(src, /aria-pressed=\{paused\}/, "a real pause control for the endless loop")
assert.match(src, /<button\s+key=\{i\}[\s\S]*?aria-label=\{list\[i\]\.title/, "every phone is a labelled button")
assert.match(src, /Math\.exp\(-dt \/ 0\.6\)/, "pointer tilt is time-damped, not a per-frame lerp")

// ---------- no reference identifiers ----------
const REFERENCE = [/Mobile Mockup/i, /iPhone/i, /Studio Size/i, /pixlpin/i, /\bApple\b/, /framer/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "reference identifier: " + re)
for (const n of ["05", "839", "28", "08"]) assert.doesNotMatch(src, new RegExp('word\\("' + n + '"'), "reference numeral on a case: " + n)
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /Client 1/, "Client placeholders")
assert.match(src, /Project 01/, "Project placeholders")

// ---------- timeline (lifted from the component) ----------
const T = await liftRegion(src, "timeline")
const N = 6
const mod = (a) => ((a % 360) + 360) % 360
const near0 = (a) => Math.min(mod(a), 360 - mod(a))
assert.ok(Math.abs(T.HALF - 3.4) < 0.05, "half-loop matches the reference's 3.4 s")
assert.ok(Math.abs(T.HOLD - 0.35) < 0.06, "stack hold matches the reference's 0.35 s")
assert.ok(T.WHIP_AT < T.SWITCH && T.SWITCH < T.HALF - T.FOLD, "the ring order hands over mid-whip, while the hand is fully open")

for (const [from, to] of [[0, 1], [3, 4], [5, 0], [1, 4]]) {
  // starts and ends as a single upright stack
  for (const u of [0, T.HALF]) {
    const p = T.pose(u, from, to)
    assert.ok(p.s < 1e-9, "closed at " + u)
    for (let i = 0; i < N; i++) assert.ok(near0(T.phoneAngle(i, p)) < 0.01, "phone " + i + " upright at " + u + " (" + from + "→" + to + ")")
    assert.equal(p.ref, u === 0 ? from : to, "the right case is on top at " + u)
  }
  assert.ok(T.pose(T.HOLD + T.OPEN, from, to).s > 0.999, "fully open after the bloom")
  // continuous: no phone jumps between 1 ms samples, across the hand-over too
  let prev = null
  let maxStep = 0
  for (let ms = 0; ms <= T.HALF * 1000; ms++) {
    const p = T.pose(ms / 1000, from, to)
    const a = Array.from({ length: N }, (_, i) => T.phoneAngle(i, p))
    if (prev) for (let i = 0; i < N; i++) maxStep = Math.max(maxStep, near0(a[i] - prev[i]))
    prev = a
  }
  assert.ok(maxStep < 1.2, "no jumps, largest 1 ms step " + maxStep.toFixed(3) + "°")
  // the whip only ever turns one way (counter-clockwise) and turns far enough
  let last = Infinity
  const angTo = (u) => {
    const p = T.pose(u, from, to)
    return T.phoneAngle(to, p)
  }
  for (let u = T.WHIP_AT; u <= T.HALF; u += 0.01) {
    const a = angTo(u)
    assert.ok(a <= last + 1e-6, "whip never reverses at " + u.toFixed(2))
    last = a
  }
  assert.ok(angTo(T.WHIP_AT) - angTo(T.HALF) >= T.MIN_WHIP, "the whip turns at least MIN_WHIP")
}
// the seam hole: the ring's last phone cuts the top phone only where it really lies over it
{
  const open = T.pose(1.3, 0, 1)
  const hole = T.seamHole(T.phoneAngle(0, open), T.phoneAngle(5, open), 0, 0, 23.6)
  const pts = [...hole.matchAll(/(-?[\d.]+)% (-?[\d.]+)%/g)].slice(5).map((m) => [+m[1], +m[2]])
  assert.equal(pts.length, 5, "a closed four-corner hole")
  // the hole covers part of the top phone's inner end (bottom of its box) and none of its outer end
  assert.ok(pts.some(([x, y]) => y > 50 && y < 140 && x > -20 && x < 120), "hole reaches the inner end")
  assert.ok(pts.every(([, y]) => y > 30), "the camera end is never cut")
}
assert.match(src, /p\.s > 0\.5 \? seamHole/, "the seam only cuts while the flower is open (the two phones are 150° apart at s = 0.5)")
assert.match(css, /\.pcb-ring\{[^}]*transform-style:flat/, "phones never intersect in 3D: the ring is one flat layer ordered by z-index")

// the bloom opens counter-clockwise from the case on top, like a hand of cards
const mid = T.pose(T.HOLD + T.OPEN / 2, 0, 1)
for (let i = 1; i < N; i++) assert.ok(T.phoneAngle(i, mid) < T.phoneAngle(i - 1, mid), "fan opens counter-clockwise")

console.log("phone-case-bloom: ok")
