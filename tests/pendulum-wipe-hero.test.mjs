// Install-safety and motion check for components/pendulum-wipe-hero.
// Run: node tests/pendulum-wipe-hero.test.mjs
//
// First half: source assertions for the rules that only fail once the file is
// installed somewhere else. Second half: lifts the "// #region physics" and
// "// #region wipe" blocks out of the component and runs them, so the swing's
// period, damping, the charm's secondary swing and the wipe geometry can't drift.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(new URL("../components/pendulum-wipe-hero/pendulum-wipe-hero.tsx", import.meta.url), "utf8")
const demo = readFileSync(new URL("../components/pendulum-wipe-hero/demo.tsx", import.meta.url), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

// --- install safety -------------------------------------------------------
assert.match(src, /height = "100svh"/, "root height defaults to a definite length")
assert.ok(src.includes("height,\n          width: \"100%\""), "root gets the height prop and width:100%")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full anywhere: percentage heights collapse once installed")
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /`/, "no backticks")
assert.doesNotMatch(src, /\$\{/, "no ${")
assert.doesNotMatch(src, /(^|[{}"])\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")
assert.match(src, /\.pwh-charm img\{[^}]*max-width:none/, "charm images guard Tailwind Preflight's max-width")
assert.match(src, /width=\{Math\.round\(charmSize\)\}/, "charm image carries explicit width")
assert.match(src, /height=\{Math\.round\(charmSize \* [\d.]+\)\}/, "charm image carries explicit height")
assert.match(demo, /from "@\/components\/ui\/pendulum-wipe-hero"/, "demo imports the installed path")
assert.match(demo, /height=\{720\}/, "demo has an explicit px height (100svh renders huge in 21st's preview)")

// Only react, and nothing undeclared.
const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies }
for (const i of imports) assert.ok(i === "react" || deps[i], "undeclared import " + i)
assert.deepEqual(imports, ["react"], "the component needs nothing but react")

// Own palette: inline tokens on the root, never the host's colours.
assert.ok(src.includes('"--color-background": INK,'), "root sets its own --color-background")
assert.ok(src.includes('"--color-foreground": BONE,'), "root sets its own --color-foreground")
assert.ok(src.includes('const INK = "#141414"') && src.includes('const BONE = "#ece7dd"'), "one fixed palette: black and bone")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "never inherit host colours")
const tokens = new Set((src.match(/var\(--color-[a-z-]+/g) || []).map((t) => t.slice(4)))
for (const t of tokens)
  assert.ok(["--color-background", "--color-foreground", "--color-muted-foreground", "--color-border", "--color-primary"].includes(t), "unexpected token " + t)

// Pictures come from the deployed site, never from this repo.
assert.ok(src.includes('const CHARM = "https://kedhar-components.pages.dev/pendulum-wipe-hero/charm-fashion.webp"'), "absolute asset URL")

// Reduced motion: JS and CSS.
assert.ok(src.includes('matchMedia("(prefers-reduced-motion: reduce)")'), "JS checks reduced motion")
assert.ok(src.includes("@media (prefers-reduced-motion:reduce){.pwh-in,.pwh-fade{animation:none}"), "CSS honours reduced motion")
assert.match(src, /if \(!st\.reduced && !st\.drag && st\.autoplay/, "no pumping when motion is reduced")
assert.ok(src.includes("const px = reduced ? g * 0.5 : w / 2"), "reduced motion parks the cord in the gutter, clear of text")
assert.ok(src.includes("@media (prefers-reduced-motion:reduce){.pwh-in,.pwh-fade{animation:none}.pwh-sheet"), "menu sheet doesn't slide with reduced motion")

// Input wiring.
assert.ok(src.includes("setPointerCapture"), "drag uses pointer capture")
assert.match(src, /\.pwh-charm\{[^}]*touch-action:none/, "only the charm blocks touch scrolling")
assert.doesNotMatch(src, /\.pwh-root\{[^}]*touch-action/, "the hero itself still scrolls on phones")
assert.ok(src.includes('e.key === "ArrowLeft" || e.key === "ArrowRight"'), "keyboard can swing the charm")
assert.doesNotMatch(src, /industr|pwh-chip|aria-pressed/i, "one screen: no industry switcher")
assert.ok(src.includes('aria-label={"Bag, " + bagCount'), "bag button announces its count")
assert.ok(src.includes('role="dialog"') && src.includes('e.key === "Escape"'), "mobile menu is a dialog that Escape closes")
assert.ok(src.includes("aria-expanded={menu}"), "menu button reports its state")
assert.ok(src.includes("aria-hidden={bone ? true : undefined}") && src.includes("const tab = bone ? -1 : undefined"), "the mirrored face is out of the a11y tree and tab order")
assert.ok(src.includes('aria-live="polite"'), "headline changes are announced")
assert.match(src, /\.pwh-charmbox\{[^}]*filter:drop-shadow/, "shadow sits on the non-rotating wrapper, so the light stays put")

// No reference identifiers.
for (const bad of ["orbit", "stackly", "smartduke", "pulse", "WE GOT YOU", "FETCHED"])
  assert.ok(!src.toLowerCase().includes(bad.toLowerCase()), "reference identifier: " + bad)

// --- lift the logic out and run it ----------------------------------------
const region = (name) => {
  const m = src.match(new RegExp("// #region " + name + "\\n([\\s\\S]*?)// #endregion " + name))
  assert.ok(m, "missing region " + name)
  return m[1]
}
// Transpile with the repo's own TypeScript (a root devDependency), so the lifted
// code runs exactly as written.
const ts = (await import("typescript")).default
const code = ts
  .transpileModule(region("physics") + "\n" + region("wipe"), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  })
  .outputText.replace(/^export /gm, "")
const lib = new Function(code + "\nreturn { SWING, swingAcc, charmAcc, stepSwing, amplitudeOf, pumpTorque, angleFrom, rightOfLine, spanOf, hiddenSide }")()

// Free swing from 0.4 rad: period about 3 s, amplitude falls to ~0.84-0.9 per half swing (reference: ~0.85).
{
  const s = { a1: 0.4, w1: 0, a2: 0.4, w2: 0 }
  const peaks = []
  let prev = s.w1
  for (let i = 0; i < 240 * 12; i++) {
    lib.stepSwing(s, 0, null)
    if (Math.sign(s.w1) !== Math.sign(prev) && prev !== 0) peaks.push([i * lib.SWING.dt, Math.abs(s.a1)])
    prev = s.w1
  }
  assert.ok(peaks.length >= 6, "keeps swinging for a while")
  const half = (peaks[4][0] - peaks[2][0]) / 2
  assert.ok(half > 1.35 && half < 1.7, "half period " + half.toFixed(2) + " s (reference about 1.55 s)")
  const ratio = peaks[3][1] / peaks[2][1]
  assert.ok(ratio > 0.8 && ratio < 0.92, "decay per half swing " + ratio.toFixed(3))
}

// Secondary swing: yank the rope and the charm lags, overshoots, then settles back in line.
{
  const s = { a1: 0, w1: 0, a2: 0, w2: 0 }
  let maxLag = 0
  let lagSignFlips = 0
  let prevLag = 0
  for (let i = 0; i < 240 * 2.5; i++) {
    lib.stepSwing(s, 0, i < 240 * 0.35 ? 0.4 * i / (240 * 0.35) : i < 240 * 0.6 ? 0.4 : null)
    const lag = s.a2 - s.a1
    maxLag = Math.max(maxLag, Math.abs(lag))
    if (i > 10 && Math.sign(lag) !== Math.sign(prevLag) && Math.abs(lag) > 1e-3) lagSignFlips++
    prevLag = lag
  }
  assert.ok(maxLag > 0.08, "the charm visibly lags the rope (" + maxLag.toFixed(3) + " rad)")
  assert.ok(lagSignFlips >= 1, "the charm overshoots past the rope line at least once")
  const s2 = { a1: 0.3, w1: 0, a2: 0.6, w2: 0 }
  for (let i = 0; i < 240 * 2.5; i++) lib.stepSwing(s2, 0, null)
  assert.ok(Math.abs(s2.a2 - s2.a1) < 0.03, "the wobble settles within 2.5 s")
}

// The pump reaches and holds a target amplitude from rest-ish.
{
  const s = { a1: 0.05, w1: 0, a2: 0.05, w2: 0 }
  for (let i = 0; i < 240 * 20; i++) lib.stepSwing(s, lib.pumpTorque(s, 0.5), null)
  const amp = lib.amplitudeOf(s)
  assert.ok(Math.abs(amp - 0.5) < 0.05, "pump holds amplitude near target (" + amp.toFixed(3) + ")")
}

// A wild fling stays bounded.
{
  const s = { a1: 0, w1: 3.2, a2: 0, w2: 0 }
  let max = 0
  for (let i = 0; i < 240 * 4; i++) {
    lib.stepSwing(s, 0, null)
    max = Math.max(max, Math.abs(s.a1))
    assert.ok(Number.isFinite(s.a1) && Number.isFinite(s.a2), "stays finite")
  }
  assert.ok(max < 1.6, "a fling never loops over the top (" + max.toFixed(2) + ")")
}

// Wipe geometry.
{
  const W = 1440, H = 900, P = [720, -1098]
  // Vertical line through the centre: right half.
  const poly = lib.rightOfLine(P, 0, W, H)
  const xs = poly.map((p) => p[0])
  assert.equal(Math.min(...xs), 720)
  assert.equal(Math.max(...xs), 1440)
  // Steep angle: the line leaves through a side, not the bottom; polygon still closes.
  const steep = lib.rightOfLine(P, -0.7, W, H)
  assert.ok(steep.length >= 3, "polygon survives a side exit")
  assert.ok(steep.every((p) => p[0] >= -1e-6 && p[0] <= W + 1e-6 && p[1] >= -1e-6 && p[1] <= H + 1e-6), "polygon stays in the box")
  assert.equal(lib.rightOfLine(P, 1.2, W, H).length, 0, "fully past the right: nothing on the right")
  const span = lib.spanOf(P, 0, 0, W, H)
  assert.equal(lib.hiddenSide(span[0] - 0.01, span), "L")
  assert.equal(lib.hiddenSide(span[1] + 0.01, span), "R")
  assert.equal(lib.hiddenSide(0, span), null)
  assert.ok(span[1] < 0.75, "the frame clears at a reachable angle on desktop (" + span[1].toFixed(2) + ")")
}

// Copy swaps only while the face is hidden over the whole headline zone.
assert.ok(src.includes("const hid = hiddenSide(a, zone)"), "a face swaps its line only while hidden over the whole headline zone")
assert.match(src, /if \(hid === "L"\) \{\n\s+if \(st\.armed\.L\)/, "answer face swaps once per covering")
assert.match(src, /if \(hid === "R"\) \{\n\s+if \(st\.armed\.R\)/, "question face swaps once per covering")

console.log("pendulum-wipe-hero: all assertions passed")
