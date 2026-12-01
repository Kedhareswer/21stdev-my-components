// Install-safety and choreography check for components/bracket-lock-logo-preloader.
// Run: node tests/bracket-lock-logo-preloader.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { checkComponent, liftRegion } from "./_component-safety.mjs"

const slug = "bracket-lock-logo-preloader"
const P = "kbl"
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
assert.ok(still * CYCLE >= SETTLED && still * CYCLE < 3.3, "reduced motion holds the finished mark: " + still * CYCLE)
assert.match(css, /animation-play-state:paused/, "and holds it still")
// Played once, it stops on the finished mark.
const pad = +src.match(new RegExp("String\\(\\(" + P.toUpperCase() + "_SETTLED \\+ ([0-9.]+)\\)"))[1]
assert.ok(SETTLED + pad < 3.3, "loop={false} stops before the exit begins")

// The brackets close into the four corners of a square: one per quadrant, a quarter turn apart.
const ang = [0, 1, 2, 3].map((i) => +R.kblBracket(i, 90, 7.6, 0.5).match(/rotate\(([-0-9.]+)deg\)/)[1] % 360)
assert.deepEqual(ang, [315, 45, 135, 225], "final bracket angles sit on the diagonals")
assert.match(R.kblBracket(0, 0, 21, 1), /translateX\(calc\(var\(--kbl-u\) \* 21\)\) rotate\(135deg\) scale\(1\)/, "a bracket opens towards the centre")
// HTML layers are never scaled up (Chrome rasterises at layout size).
for (const m of src.matchAll(/scale\(([0-9.]+)\)/g)) assert.ok(+m[1] <= 1, "no upscale: " + m[0])
assert.match(css, /\.kbl-word\{display:grid;animation-name:kbl-open\}/, "the mark slides aside by the word's own width, not a guessed offset")
console.log("bracket-lock-logo-preloader: ok")
