// Install-safety and motion checks for components/waypoint-onboarding.
// Run: node tests/waypoint-onboarding.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "waypoint-onboarding"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/waypoint-onboarding"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function WaypointOnboarding\(/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /new (Map|Set)</, "no generic constructor type arguments")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "min\(100svh, 860px\)"/, "height defaults to a definite length")
for (const t of ["background", "foreground", "muted-foreground", "border", "primary"]) assert.match(src, new RegExp('"--color-' + t + '": "'), "root sets --color-" + t + " inline")
assert.match(src, /background: "var\(--color-background\)"/, "root paints its own background")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.doesNotMatch(src, /<img\b/, "no images: cards, stamps and icons are HTML and SVG")

// no reference identifiers or lifted copy
const REFERENCE = [/plan ?& ?go/i, /barcelona/i, /\brome\b/i, /spring vacation/i, /surfing/i, /beaches/i, /ancient egypt/i, /with jack/i, /luggage/i, /documents/i, /LH ?234/, /transfer to airport/i, /baggage drop/i, /\$?1,?984/, /\b1540\b/, /\b444\b/, /expences/i, /let's do it/i, /got it/i, /in one place/i, /all details/i, /step-by-step/i, /"Continue"/, /\btrip\b/i, /framer/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "reference copy or identifier: " + re)
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /finishHref = "mailto:"/, "the last step writes to him")
assert.match(src, /Client 1/, "Client placeholders")
assert.match(src, /Project 01/, "Project placeholders")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^(from|to|\d+%)$/.test(sel)) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".wo-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 80, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.wo-root\{[^}]*container-type:size/, "root is the size container")
assert.match(flat, /\.wo-frame\{[^}]*position:absolute[^}]*inset:0/, "layout lives one level in, so the root's own container queries apply")
assert.match(flat, /@container \(min-width: 880px\)/, "real desktop layout, not a centred phone")
assert.match(flat, /\.wo-stage\{[^}]*touch-action:pan-y/, "horizontal swipe on the strip, vertical scroll still works")
assert.match(flat, /\.wo-card::after\{[^}]*mix-blend-mode:multiply/, "paper grain on every card")
assert.match(flat, /\.wo-stamp\{[^}]*mask-image:/, "stamps print as worn ink")
assert.match(flat, /\.wo-glass\{[^}]*backdrop-filter:/, "frosted tiles")
assert.match(flat, /prefers-reduced-motion: reduce\)\{[^}]*\.wo-t[^}]*transition:none!important/, "reduced motion drops the copy slide")
assert.match(src, /prefers-reduced-motion: reduce\)"\)\.matches/, "reduced motion jumps the strip")
assert.match(src, /IntersectionObserver/, "builds in when scrolled into view")
assert.match(src, /setPointerCapture/, "drag keeps the pointer")
assert.match(src, /e\.pointerType === "mouse"/, "pointer depth is mouse-only")
for (const k of ["ArrowLeft", "ArrowRight", "Home", "End"]) assert.ok(src.includes('"' + k + '"'), "keyboard: " + k)
assert.match(src, /aria-live="polite"/, "step changes are announced")
assert.match(src, /aria-current=\{[^}]*"step"/, "rail marks the current step")
assert.match(src, /focus\(\{ preventScroll: true \}\)/, "focus follows the button/link swap on the last step")
assert.match(src, /el\.style\.zIndex = /, "the centred scene stacks over its neighbours")
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- motion, as shipped ----------
const start = src.indexOf("// #region motion")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "region markers")
const M = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { springStep, rubber, snapTarget, copyState, OMEGA, FRONT_OMEGA, EXIT, ENTER, ENTER_DELAY } = M

// the strip covers 95% of a step in about 0.4 s (the reference's switch) and never overshoots
let x = 0, v = 0, t = 0, max = 0, t95 = 0
while (t < 2) { [x, v] = springStep(x, v, 1, OMEGA, 1 / 60); t += 1 / 60; max = Math.max(max, x); if (!t95 && x >= 0.95) t95 = t }
assert.ok(t95 > 0.3 && t95 < 0.5, "95% of the move in 0.3-0.5 s, took " + t95.toFixed(2))
assert.ok(Math.abs(1 - x) < 1e-4, "settles on the step")
assert.ok(max <= 1.0001, "critically damped, no overshoot")
// a 250 ms frame gap stays stable
;[x, v] = springStep(0, 0, 1, OMEGA, 0.25)
assert.ok(x > 0 && x < 1.01 && Number.isFinite(v), "sub-stepping keeps big gaps stable")
// the front layer chases at its own rate
assert.ok(FRONT_OMEGA !== OMEGA, "front tiles move on their own spring")
// copy: exit finishes before enter starts, so no double exposure
assert.ok(ENTER_DELAY >= EXIT, "new copy waits for the old copy to leave")
assert.ok(EXIT + ENTER <= 0.5, "swap fits the strip's settle time")
assert.ok(flat.includes("transition:opacity ." + String(EXIT).split(".")[1] + "s"), "CSS exit time matches EXIT")
assert.ok(flat.includes("opacity ." + String(ENTER).split(".")[1] + "s cubic-bezier(.2,.7,.2,1) ." + String(ENTER_DELAY).split(".")[1] + "s"), "CSS enter time and delay match")
// rubber band and snapping
assert.equal(rubber(1.5, 4), 1.5)
assert.ok(rubber(-1, 4) > -0.5 && rubber(-1, 4) < 0, "pulls back past the first step")
assert.ok(rubber(4, 4) < 3.5, "pulls back past the last step")
assert.equal(snapTarget(1, 1.2, 0, 4), 1, "a short drag springs back")
assert.equal(snapTarget(1, 1.2, 2, 4), 2, "a flick moves one step")
assert.equal(snapTarget(1, 1.2, -2, 4), 0, "a flick back moves one step back")
assert.equal(snapTarget(1, 3.4, 0, 4), 2, "never more than one step per drag")
assert.equal(snapTarget(3, 3.2, 5, 4), 3, "never past the last step")
assert.equal(snapTarget(0, -0.2, -5, 4), 0, "never before the first step")
assert.deepEqual([0, 1, 2, 3].map((i) => copyState(i, 1)), ["is-prev", "is-on", "is-next", "is-next"])
console.log("waypoint-onboarding: all checks passed")
