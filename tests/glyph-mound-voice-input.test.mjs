// Install-safety and timeline check for components/glyph-mound-voice-input.
// Run: node tests/glyph-mound-voice-input.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const src = readFileSync(
  new URL("../components/glyph-mound-voice-input/glyph-mound-voice-input.tsx", import.meta.url),
  "utf8",
)

// ---- Install safety ------------------------------------------------------
// A root that inherits its height collapses to 0px once installed.
assert.ok(/height = "100svh"/.test(src), "stage height must default to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full anywhere")
// 21st wraps demos in a flex row; without an explicit width the stage shrinks to the card.
assert.ok(src.includes('width: "100%"'), "root needs an explicit width:100%")

assert.doesNotMatch(src, /@import/, "no @import — the host owns Tailwind and fonts")
assert.doesNotMatch(src, /^\s*(\*|body|:root|html)\s*{/m, "no bare global resets")
const css = [...src.matchAll(/<style>\{`([\s\S]*?)`\}<\/style>/g)].map((m) => m[1]).join("\n")
assert.ok(css.length > 0, "scoped keyframes live in an inline <style>")
assert.doesNotMatch(css, /\$\{/, "no interpolation inside the CSS string")
assert.ok(/gmv-/.test(css) && !/@keyframes (?!gmv-)/.test(css), "keyframes are prefixed so they can't clash")

// Only the semantic tokens dev/styles.css promises.
const tokens = new Set([...src.matchAll(/var\(--([a-z-]+)\)/g)].map((m) => m[1]))
for (const t of tokens) {
  assert.ok(["color-foreground", "color-background", "color-muted-foreground"].includes(t), `unexpected token --${t}`)
}

// Black in every host theme: the palette is pinned on the component's own root.
assert.ok(src.includes('"--color-background": "#0b0b0b"') && src.includes('"--color-foreground": "#f4f4f4"'), "root pins a black palette")
assert.ok(src.includes('colorScheme: "dark"'), "root declares a dark colour scheme")

// Motion is not optional.
assert.ok(src.includes("prefers-reduced-motion: reduce"), "reads prefers-reduced-motion")
assert.ok(src.includes("motion-reduce:transition-none"), "CSS transitions honour reduced motion")

// The canvas loop must stop off-screen and must not leak.
assert.ok(src.includes("IntersectionObserver") && src.includes("document.hidden"), "pauses off-screen and in hidden tabs")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()") && src.includes("io.disconnect()"), "cleans up")
// Device pixel ratio, or the grains blur on retina screens.
assert.ok(/devicePixelRatio/.test(src), "canvas is drawn at device pixel ratio")

// Both variants exist and are switched by one prop.
assert.ok(src.includes('variant = "glyph"'), "glyph is the default variant")
assert.ok(src.includes('v === "glyph"'), "glyph branch")
for (const f of ["demo.tsx", "demo-dots.tsx"]) {
  const d = readFileSync(new URL(`../components/glyph-mound-voice-input/${f}`, import.meta.url), "utf8")
  assert.ok(d.includes('from "@/components/ui/glyph-mound-voice-input"'), `${f} imports the install path`)
}
assert.ok(
  readFileSync(new URL("../components/glyph-mound-voice-input/demo-dots.tsx", import.meta.url), "utf8").includes('variant="dots"'),
  "demo-dots shows the dots variant",
)

// ---- Timeline (executed) -------------------------------------------------
const region = src.match(/\/\/ #region timeline([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = region[1]
  .replace(/export /g, "")
  .replace(/^interface[\s\S]*?^}/m, "")
  .replace(/\): Timeline \{/g, ") {")
  .replace(/\): Phase \{/g, ") {")
  .replace(/\(words: number\)/g, "(words)")
  .replace(/\(words: number, tap: number, preClear: boolean, loop: boolean\)/g, "(words, tap, preClear, loop)")
  .replace(/\(tl: Timeline, t: number\)/g, "(tl, t)")
  .replace(/\(tl: Timeline, t: number, loop: boolean\)/g, "(tl, t, loop)")
  .replace(/\(_, i\)/g, "(_, i)")
  .replace(/\(s, i\)/g, "(s, i)")
const { T, makeTimeline, phaseAt, stopEarly, clearSpan } = new Function(`${js}; return { T, makeTimeline, phaseAt, stopEarly, clearSpan }`)()

const tl = makeTimeline(17, 0.55, false, true)
// Ordering: tap < first word < thinking < done < clear < placeholder < next.
assert.ok(tl.tap < tl.spawns[0] && tl.spawns[16] < tl.think && tl.think < tl.done && tl.done < tl.clear && tl.clear < tl.placeholder && tl.placeholder < tl.next)
// The mound starts sinking while the last words are still in flight.
assert.ok(tl.fall < tl.spawns[16] && tl.fall > tl.spawns[0])
// 17 words reproduce the reference's ~14 s loop.
assert.ok(Math.abs(tl.next - 14.6) < 0.3, `loop length ${tl.next.toFixed(2)} s`)
assert.equal(phaseAt(tl, 0.2), "idle")
assert.equal(phaseAt(tl, 1), "listening")
assert.equal(phaseAt(tl, tl.think + 0.1), "thinking")
assert.equal(phaseAt(tl, tl.done + 0.1), "done")
assert.equal(phaseAt(tl, tl.clear + 0.1), "clearing")
assert.equal(phaseAt(tl, tl.placeholder + 0.1), "idle")
// Without autoPlay the text stays until the next tap.
assert.equal(makeTimeline(5, 0, false, false).clear, Infinity)
// A pre-clearing take reports "clearing" before its tap.
assert.equal(phaseAt(makeTimeline(5, 1, true, false), 0.5), "clearing")

// Stop early: words still to come leave in a burst, order kept, nothing in the past moves.
const t = tl.spawns[4] + 0.01
const s = stopEarly(tl, t, true)
assert.deepEqual(s.spawns.slice(0, 5), tl.spawns.slice(0, 5))
for (let i = 5; i < 17; i++) assert.ok(s.spawns[i] > t && s.spawns[i] >= s.spawns[i - 1], "burst keeps order")
assert.ok(s.spawns[16] - t < 1.0, "burst is quick")
assert.ok(s.think > s.spawns[16] && s.fall <= t + 1e-9, "sinks from the press, no jump")
// Stop is a no-op outside listening.
assert.equal(stopEarly(tl, tl.think + 0.1, true), tl)
assert.ok(clearSpan(17) === 16 * T.clearStagger + T.clearDur)

console.log("glyph-mound-voice-input: ok")
