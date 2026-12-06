// Install-safety, physics and drive checks for toybox-drive-world.
// Run: node tests/toybox-drive-world.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/toybox-drive-world/", import.meta.url)
const src = readFileSync(new URL("toybox-drive-world.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three"], "no dependencies beyond react and three core (no three/addons)")
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /https?:\/\//, "no remote assets or fonts: everything is built in code")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.tb-root \{[^}]*width: 100%[^}]*overflow: hidden/, "the root fills its host and never scrolls sideways")
assert.match(src, /\.tb-canvas \{[^}]*max-width: none/, "the canvas overrides Preflight's max-width")
assert.ok(src.includes("background: GROUND,") && src.includes('["--tb-cream" as string]: CREAM'), "fixed palette on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("data-audit-noscroll"), "never scrolls the host")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")
assert.doesNotMatch(src, /\bMath\.random\b/, "everything random is seeded")
const css = src.match(/const TB_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".tb-")), `unscoped selector: ${sel}`)
}

// ---- 2. Lifecycle, input, motion preferences -------------------------------
assert.ok(src.includes("prefers-reduced-motion") && /!keys\.size && !still && clock - lastInput > IDLE/.test(src), "reduced motion: no auto-drive")
assert.ok(/if \(!still\) shake =/.test(src), "reduced motion: no camera shake")
assert.ok(src.includes("new IntersectionObserver") && src.includes("onScreen = entry.isIntersecting"), "the loop pauses off-screen")
for (const s of ["cancelAnimationFrame(raf)", "io.disconnect()", "ro.disconnect()", "renderer.dispose()", "renderer.forceContextLoss()", "canvas.remove()", "m.geometry.dispose()", 'removeEventListener("keydown"', 'removeEventListener("visibilitychange"'])
  assert.ok(src.includes(s), `teardown: ${s}`)
assert.ok(src.includes("host.appendChild(canvas)"), "the WebGL canvas is created in the effect (StrictMode-safe)")
assert.match(src, /try \{\s*renderer = new THREE\.WebGLRenderer/, "no WebGL never throws the tree away")
assert.match(src, /if \(!DRIVE\.includes\(e\.code\) \|\| !active\(\)\) return\s*e\.preventDefault\(\)/, "arrow keys are captured only when the piece has focus or the pointer")
assert.ok(src.includes("tabIndex={0}") && src.includes('"pointerenter"') && src.includes('"pointerleave"'), "focusable, hover-aware")
assert.match(css, /touch-action: pan-y/, "touch: vertical swipes still scroll the host page")

// ---- 3. Copy ----------------------------------------------------------------
assert.equal((src.match(/className="tb-cta"/g) || []).length, 1, "exactly one CTA")
assert.ok(src.includes('{ label: "Say hello", href: "#contact" }'), "CTA")
assert.ok(src.includes('name = "Kedhar"') && ["Client 1", "Client 2", "Client 3"].every((c) => src.includes(c)), "copy is about Kedhar")
assert.ok(src.includes('const word = "KEDHAR"'), "the letters spell the name")
for (const re of [/bruno/i, /simon/i, /folio/i, /made by/i, /framer/i]) assert.doesNotMatch(src + demo, re, `reference identifier: ${re}`)

// ---- 4. Physics (lifted from the component) ---------------------------------
const start = src.indexOf("// #region physics")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "physics region markers missing")
const P = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const run = (world, secs) => { for (let t = 0; t < secs; t += 1 / 60) P.tbStep(world, 1 / 60) }
const near = (a, b, e) => Math.abs(a - b) < e

// a box placed at rest (awake) stays at rest and falls asleep
{
  const b = P.tbBox([0, 0.37, 0], [0.37, 0.37, 0.37], 1, P.TB_CRATE, 0.3, false)
  const w = P.tbWorld([b])
  run(w, 3)
  assert.ok(Math.hypot(b.p[0], b.p[1] - 0.37, b.p[2]) < 1e-3, "resting box does not drift: " + b.p)
  assert.ok(b.asleep, "resting box falls asleep")
}
// the letter row, placed asleep, stays exactly where it is
{
  const L = [0, 1, 2].map((i) => P.tbBox([i * 1.6, 0.86, 0], [0.75, 0.86, 0.29], 2.2, P.TB_LETTER, 0.05, true))
  const w = P.tbWorld(L)
  const before = JSON.stringify(L.map((b) => [b.p, b.q]))
  run(w, 2)
  assert.equal(JSON.stringify(L.map((b) => [b.p, b.q])), before, "sleeping letters do not move")
}
// a dropped, spinning box loses energy and its bounces get lower
{
  const b = P.tbBox([0, 3, 0], [0.37, 0.37, 0.37], 1, P.TB_CRATE)
  b.w = [1.5, 0.4, -1]
  const w = P.tbWorld([b])
  const e0 = P.tbEnergy(b)
  const apex = []
  let up = false, prevE = e0, rises = 0
  for (let t = 0; t < 5; t += 1 / 60) {
    P.tbStep(w, 1 / 60)
    if (b.v[1] > 0.05) up = true
    if (up && b.v[1] <= 0) { apex.push(b.p[1]); up = false }
    const e = P.tbEnergy(b)
    if (e > prevE + 0.05 * e0) rises++
    prevE = e
  }
  for (let i = 1; i < apex.length; i++) assert.ok(apex[i] <= apex[i - 1] + 0.02, "bounce apexes decrease: " + apex.map((a) => a.toFixed(2)))
  assert.equal(rises, 0, "energy never jumps up")
  assert.ok(P.tbEnergy(b) - P.TB.g * b.p[1] < 1e-6 && P.tbEnergy(b) < 0.2 * e0 && b.asleep, "the box settles and sleeps")
  assert.ok(P.tbBottom(b) > -0.03, "never sinks into the ground")
}
// a hard push at the top of a letter topples it; a light one does not
{
  const mk = () => P.tbBox([0, 0.86, 0], [0.75, 0.86, 0.29], 2.2, P.TB_LETTER, 0, true)
  const a = mk(), w = P.tbWorld([a])
  P.tbImpulseAt(a, [0, 1.7, 0.29], [0, 0, -9])
  run(w, 4)
  assert.ok(Math.abs(P.tbUp(a)[1]) < 0.3, "pushed letter topples: up.y=" + P.tbUp(a)[1].toFixed(2))
  assert.ok(a.asleep && near(a.p[1], 0.29, 0.03), "and lies flat on the ground, at rest: y=" + a.p[1].toFixed(3))
  const b = mk(), w2 = P.tbWorld([b])
  P.tbImpulseAt(b, [0, 1.0, 0.29], [0, 0, -1])
  run(w2, 4)
  assert.ok(P.tbUp(b)[1] > 0.98, "a nudge rocks it but it stays standing")
}
// a stacked crate wakes with the one under it instead of floating
{
  const lo = P.tbBox([0, 0.37, 0], [0.37, 0.37, 0.37], 0.9, P.TB_CRATE, 0, true)
  const hi = P.tbBox([0, 1.112, 0], [0.37, 0.37, 0.37], 0.9, P.TB_CRATE, 0, true)
  const w = P.tbWorld([lo, hi])
  P.tbImpulseAt(lo, [0, 0.37, 0], [6, 0, 0])
  run(w, 3)
  assert.ok(P.tbBottom(hi) < 0.8, "top crate fell when the bottom one was knocked away")
}
// the car: a slow push shoves a letter without a crash; a fast hit is a crash
{
  const drive = (speed) => {
    const letter = P.tbBox([0, 0.86, 0], [0.75, 0.86, 0.29], 2.2, P.TB_LETTER, 0, true)
    const carB = P.tbBox([0, 0.46, 3], [0.6, 0.38, 1], 0, P.TB_CAR_KIND)
    const w = P.tbWorld([letter], [], carB)
    const car = { x: 0, z: 3, yaw: Math.PI, speed, steer: 0, yawRate: 0 }
    let crash = null
    for (let t = 0; t < 2; t += 1 / 60) {
      car.z += -car.speed / 60
      carB.p = [car.x, 0.46, car.z]
      carB.q = P.tbYaw(car.yaw)
      carB.v = [0, 0, -car.speed]
      w.crash = null
      P.tbStep(w, 1 / 60)
      if (w.crash && !crash) crash = w.crash
      if (car.z < -3) break
    }
    return { letter, crash }
  }
  const slow = drive(2.5)
  assert.equal(slow.crash, null, "a slow push is not a crash")
  assert.ok(Math.hypot(slow.letter.p[0], slow.letter.p[2]) > 0.3 || P.tbUp(slow.letter)[1] < 0.9, "but it does move the letter")
  const fast = drive(9)
  assert.ok(fast.crash && fast.crash.speed > P.TB.crash, "a hard hit is a crash")
}
// explosion: inside the radius bodies fly up and spin, outside they are untouched
{
  const inR = P.tbBox([1, 0.37, 0], [0.37, 0.37, 0.37], 0.9, P.TB_CRATE, 0, true)
  const outR = P.tbBox([9, 0.37, 0], [0.37, 0.37, 0.37], 0.9, P.TB_CRATE, 0, true)
  const w = P.tbWorld([inR, outR])
  assert.equal(P.tbExplode(w, [0, 0.4, 0], 4.4, 12, 5), 1)
  assert.ok(inR.v[1] > 4 && inR.v[0] > 0 && Math.hypot(...inR.w) > 0.5, "the near crate is thrown up and out, spinning")
  assert.ok(outR.asleep && outR.v.every((x) => x === 0), "the far crate is untouched")
  const a = P.tbBox([1, 0.37, 0], [0.37, 0.37, 0.37], 0.9, P.TB_CRATE, 0, true)
  P.tbExplode(P.tbWorld([a]), [0, 0.4, 0], 4.4, 12, 5)
  assert.deepEqual(a.v, inR.v, "explosions are seeded: same blast, same throw")
  run(w, 6)
  assert.ok(inR.asleep && P.tbBottom(inR) > -0.03, "debris lands and stays where it lands")
  const rest = [...inR.p]
  run(w, 3)
  assert.deepEqual(inR.p, rest, "nothing resets")
}
// drive model, pursuit, confinement
{
  const car = { x: 0, z: 0, yaw: 0, speed: 0, steer: 0, yawRate: 0 }
  for (let i = 0; i < 180; i++) P.tbDrive(car, 1, 0, 1 / 60)
  assert.ok(near(car.speed, P.TB_CAR.max, 1e-9) && car.z > 10 && near(car.x, 0, 1e-9), "accelerates straight to top speed")
  for (let i = 0; i < 300; i++) P.tbDrive(car, 0, 0, 1 / 60)
  assert.equal(car.speed, 0, "coasts to a stop")
  const c2 = { x: 0, z: 0, yaw: Math.PI, speed: 3, steer: 0, yawRate: 0 }
  for (let i = 0; i < 30; i++) P.tbDrive(c2, 1, 1, 1 / 60)
  assert.ok(c2.x < -0.1, "Left turns screen-left when driving away from the camera")
  // the demo loop goes round the name without touching it, below crash speed
  const c3 = { x: 0, z: P.TB_LOOP.cz + P.TB_LOOP.rz, yaw: Math.PI / 2, speed: 0, steer: 0, yawRate: 0 }
  let minD = Infinity, maxS = 0, laps = 0, prevA = Math.atan2(c3.z, c3.x)
  for (let i = 0; i < 60 * 40; i++) {
    const [tx, tz] = P.tbLoopTarget(c3.x, c3.z)
    const [th, tu] = P.tbSteerTo(c3, tx, tz, P.TB_LOOP.cruise)
    P.tbDrive(c3, th, tu, 1 / 60)
    const a = Math.atan2(c3.z, c3.x)
    if (prevA < -2.5 && a > 2.5) laps++
    prevA = a
    if (i > 60) minD = Math.min(minD, Math.max(Math.abs(c3.x) - 5.0, 0) + Math.max(Math.abs(c3.z) - 0.6, 0))
    maxS = Math.max(maxS, Math.abs(c3.speed))
  }
  assert.ok(minD > 1.2, "the auto-drive keeps clear of the letter row: " + minD.toFixed(2))
  assert.ok(maxS < P.TB.crash, "and never reaches crash speed")
  assert.ok(laps >= 1 && Math.abs(c3.speed) > 2, "it keeps going round")
  const c4 = { x: 20, z: 0, yaw: 0, speed: 8, steer: 0, yawRate: 0 }
  assert.ok(P.tbConfine(c4, [], 12.5, 8.6) && near(c4.x, 12.5, 1e-9), "the yard has a soft edge")
}
// fireball: pops, swells, burns to smoke, collapses
{
  const f = P.tbFireball
  assert.ok(f(0).scale < 1e-9, "starts from nothing")
  assert.ok(f(0.3).scale > 0.95 && f(0.3).burn < 0.1, "pops out yellow")
  assert.ok(f(1.0).burn > 0.5, "burns to smoke")
  assert.ok(f(1.7).scale < 1e-9, "collapses")
  for (let t = 0.01; t < 2.7; t += 0.05) assert.ok(f(t).burn >= f(t - 0.01).burn, "burn only advances")
  assert.ok(f(1.2).smoke > 0.9 && f(2.7).smoke === 0 && f(2.75).done, "smoke rises after, then it is over")
  assert.ok(Math.abs(P.tbDamp(1 / 60, 0.3) * 2 - P.tbDamp(1 / 60, 0.3) ** 2 - P.tbDamp(2 / 60, 0.3)) < 1e-9, "damping is frame-rate independent")
}

// ---- 5. Demo + wiring -------------------------------------------------------
assert.match(demo, /<ToyboxDriveWorld height="min\(100svh, 720px\)" \/>/, "demo is the component alone, bounded")
assert.match(demo, /from "@\/components\/ui\/toybox-drive-world"/)
assert.ok(tsconfig.includes('"@/components/ui/toybox-drive-world": ["./components/toybox-drive-world/toybox-drive-world.tsx"]'), "tsconfig path line")

console.log("toybox-drive-world: ok")
