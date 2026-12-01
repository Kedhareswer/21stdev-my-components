// Install-safety and choreography check for components/rolling-trail-logo-preloader.
// Run: node tests/rolling-trail-logo-preloader.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { checkComponent, liftRegion } from "./_component-safety.mjs"

const slug = "rolling-trail-logo-preloader"
const P = "krt"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const raw = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const readme = readFileSync(new URL("README.md", dir), "utf8")
// The stage defines its own palette and unit; those are the only custom properties it may read.
const vars = [...new Set([...raw.matchAll(new RegExp("(--" + P + "-[a-z0-9]+)\"?:", "g"))].map((m) => m[1]))]
const { src, demo, css } = checkComponent(slug, { prefix: P + "-", imports: ["react"], vars, minRules: 8 })

// --- install safety and contract -------------------------------------------
assert.match(src, /loop = true/, "loops by default")
assert.match(src, /onCompleteRef\.current\(\)/, "onComplete is called through a ref")
assert.match(src, /role="img"/, "the stage reads as one image")
assert.match(src, /aria-label=\{/, "with a name")
assert.match(css, new RegExp("\\." + P + "-root\\{[^}]*container-type:size"), "the root is the container its units resolve against")
assert.match(css, new RegExp("\\." + P + "-root\\{[^}]*overflow:hidden"), "nothing it moves can stretch the host page")
assert.doesNotMatch(src, /\.style\.(visibility|display)/, "nothing swaps visibility or display mid-motion")
assert.doesNotMatch(src, /transform:none/, "no state erases a base transform")
// The demo is the preloader alone, looping, at a px height that fits 21st's 674 x 420 preview.
assert.match(demo, /height=\{420\}/, "demo has a px height")
assert.doesNotMatch(demo, /loop=\{false\}|children|onComplete/, "demo is the component alone, looping")
for (const p of ["height", "duration", "loop", "onComplete"]) {
  assert.match(src, new RegExp("\\n  " + p + "\\?:"), "prop " + p)
  assert.ok(readme.includes("`" + p + "`"), "README documents " + p)
}
// No names, marks or copy from the reel.
for (const banned of [/kyras/i, /plani/i, /plaany/i, /remarquable/i, /\bost\b/i, /even simpler/i, /what if it was/i, /instagram/i, /deverre/i]) {
  assert.doesNotMatch(src + demo + readme, banned, "no identifiers from the reference: " + banned)
}

// --- one clock ---------------------------------------------------------------
const R = await liftRegion(src, "timeline")
const CYCLE = R[P.toUpperCase() + "_CYCLE"]
const SETTLED = R[P.toUpperCase() + "_SETTLED"]
assert.ok(SETTLED > 0 && SETTLED < CYCLE, "settles inside the loop")
const kf = R[P + "Keyframes"]("t", [[0, "a:0;"], [SETTLED, "a:1;", "ease"], [CYCLE, "a:2;"]], CYCLE)
const pcts = [...kf.matchAll(/([0-9.]+)%\{/g)].map((m) => +m[1])
assert.deepEqual(pcts, [0, Math.round((SETTLED / CYCLE) * 100000) / 1000, 100], "seconds become percentages of one cycle")
assert.match(kf, /animation-timing-function:ease/, "each segment carries its own easing")
// Reduced motion: one still frame of the finished mark, before it starts to leave.
const still = +css.match(new RegExp("animation-delay:calc\\(var\\(--" + P + "-t\\) \\* -([0-9.]+)\\)"))[1]
assert.ok(still * CYCLE >= SETTLED && still * CYCLE < 4.5, "reduced motion holds the finished mark: " + still * CYCLE)
assert.match(css, /animation-play-state:paused/, "and holds it still")
// Played once, it stops on the finished mark.
const pad = +src.match(new RegExp("String\\(\\(" + P.toUpperCase() + "_SETTLED \\+ ([0-9.]+)\\)"))[1]
assert.ok(SETTLED + pad < 4.5, "loop={false} stops before the exit begins")

// The path starts where the ball rests in the sentence, and is sampled evenly by length.
const segs = R.krtPath()
assert.deepEqual(segs[0][0], [0, 0], "the loop starts at the ball's rest")
const pts = R.krtSamples(401)
const d = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
const mean = d.reduce((a, b) => a + b) / d.length
for (const x of d) assert.ok(Math.abs(x - mean) / mean < 0.03, "samples are evenly spaced by length")
// Ball and trail share one progress value: the dash offset and the ball's place come from the same p.
assert.equal(R.krtDraw(0), 0)
assert.equal(Math.round(R.krtDraw(1) * 1e6) / 1e6, 1)
for (let x = 0.02; x <= 1; x += 0.02) assert.ok(R.krtDraw(x) >= R.krtDraw(x - 0.02), "draw progress never runs backwards")
assert.match(src, /const p = krtDraw\(f\)\n    const q = pts\[Math\.round\(p \* 400\)\]/, "the ball is placed at the trail's own progress")
assert.match(src, /stroke-dashoffset:" \+ \(p === 0 \? 1\.02 : 1 - Math\.min\(p, KRT_TRAIL\)\)/, "the trail is drawn to the same progress")
assert.ok(R.KRT_TRAIL < 1 && R.KRT_TRAIL > 0.85, "the trail stops short so the dot stands apart")
assert.match(css, /stroke-dasharray:1 2/, "hidden trail leaves no round cap behind")
for (const m of src.matchAll(/scale\(([0-9.]+)\)/g)) assert.ok(+m[1] <= 1, "no upscale: " + m[0])
console.log("rolling-trail-logo-preloader: ok")
