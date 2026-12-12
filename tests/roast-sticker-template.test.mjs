// Runnable check for components/roast-sticker-template: install safety, the motion helpers, the tick's
// micro-interaction rules and the copy.
// Run: node tests/roast-sticker-template.test.mjs
//
// What breaks silently here: a selector that leaks out of .rs-root, a note animation that fills forwards (then the
// stack's fade levels and the outgoing note never change), two owl faces fading at once (the outline dips and the
// faces double-expose), a settle timer that undoes the next tick, a squash that stacks on rapid taps, or copy that
// names the reference.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "roast-sticker-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")

assert.match(demo, /from "@\/components\/ui\/roast-sticker-template"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "the demo uses a px height (100svh renders huge in 21st's preview)")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]).filter((u) => !u.startsWith("http://www.w3.org/"))
assert.deepEqual(
  [...new Set(urls)].sort(),
  ["https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=Gochi+Hand&display=swap", "https://kedhar-components.pages.dev/roast-sticker-template/"].sort(),
  "only the font stylesheet and the template's own image folder are fetched",
)
assert.doesNotMatch(demo, /https?:\/\//, "the demo is self-contained")
assert.match(src, /cancelAnimationFrame\(raf\)/, "the loop is cancelled on unmount")
assert.match(src, /ro\.disconnect\(\)/, "the ResizeObserver is released")
assert.match(src, /removeEventListener\("pointermove"/, "pointer listeners are removed")
assert.equal(src.split("window.clearTimeout(settleRef.current)").length - 1, 2, "the settle timer is cleared per tick and on unmount")
assert.match(src, /"\.rs-root img\{display:block;max-width:none;/, "Preflight can't shrink the images")

const css = src.slice(src.indexOf("const CSS ="))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /\.rs-root\{[^}]*box-sizing:border-box;width:100%/, "the root sizes itself even without Preflight")
assert.match(css, /@media \(max-height:520px\) and \(min-width:560px\)\{\.rs-nav\{justify-content:flex-end\}/, "in 21st's short preview the logo leaves the top-left corner")
assert.doesNotMatch(css, /transition:all|scale\(0\)|ease-in[;,}) ]/, "no transition:all, scale(0) or ease-in")
let rules = 0
const body = css.replace(/^const CSS =\s*/, "").replace(/\/\*[^*]*\*\//g, "")
for (const m of body.matchAll(/(?<=^|[{}"])\s*([^{}"+]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^\.rs-/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 150, "the scope check saw real rules, saw " + rules)

// ---- micro-interactions ----------------------------------------------------
assert.match(css, /\.rs-note\{[^}]*animation:rs-note-in [^}]*backwards\}/, "notes enter with backwards fill, so the stack's opacity levels and the outgoing fade still apply")
assert.match(css, /\.rs-note\.is-out\{opacity:0/, "the fourth note fades out")
assert.match(css, /"\.rs-owl img\{position:absolute;inset:0;width:100%;opacity:0\}"/, "owl faces never crossfade (two faces would blend)")
assert.match(src, /faceRef\.current = window\.setTimeout\(\(\) => setMood\(m\), 140\)/, "the face changes at the squash's peak")
assert.match(src, /timers\.push\(window\.setTimeout\(cut, 120\)\)/, "the preloader's faces cut at the squash's peak too")
assert.match(src, /squashRef\.current\?\.cancel\(\)/, "a new tick replaces the running squash")
assert.match(src, /bubbleAnimRef\.current\?\.cancel\(\)/, "a new tick replaces the running bubble swap")
assert.equal(src.split("window.clearTimeout(faceRef.current)").length - 1, 2, "the face timer is cleared per change and on unmount")

// ---- preloader ---------------------------------------------------------------
assert.match(src, /sessionStorage\.getItem\(SEEN_KEY\)/, "the preloader plays once per visit")
assert.match(src, /window\.addEventListener\("pointerdown", onSkip\)[\s\S]*window\.addEventListener\("keydown", onSkip\)/, "click or any key skips it")
assert.match(src, /html\.style\.overflow = "hidden"/, "nothing scrolls under it")
assert.match(src, /unlock\(\)/, "scrolling comes back")
assert.match(css, /\.rs-pre-bg\{position:absolute;inset:0;background:var\(--rs-bg\);opacity:\.996\}/, "a near-opaque cover: nothing shows underneath, but the hero is rastered before the flight")
assert.match(css, /\.rs-pre-morph\{[^}]*border-radius:28%/, "the preloader tile has the logo's radius ratio")
assert.match(css, /\.rs-logo\{[^}]*border-radius:28%/, "the logo has the same radius ratio")
assert.match(css, /\.rs-pre-face\{position:relative;width:150%;aspect-ratio:1;margin:-2\.78% 0 0 -25%/, "the preloader's crop")
assert.match(css, /\.rs-logo img\{width:150%;max-width:none;margin:-2\.78% 0 0 -25%\}/, "is the logo's crop")
assert.match(src, /className="rs-brand-t" style=\{\{ opacity: preGone \? 1 : 0 \}\}/, "the nav name waits for the flying name, so it never reads double")
assert.match(src, /PRE_FACES: Asset\[\] = \[[^\]]*"grumpy"\]/, "the preloader ends on the logo's face")
assert.match(css, /\.rs-in,\.rs-pop,\.rs-note,\.rs-pre-morph,\.rs-pre-name>span,\.rs-pre-skip\{animation:none !important\}/, "reduced motion drops the preloader's movement")
assert.match(src, /\{ transform: "none" \},\n\s+\{ transform: "translateY\(" \+ 5 \* k/, "the squash starts from rest, never popping at t=0")
assert.match(css, /\.rs-bubble\{[^}]*transform-origin:85% 100%\}/, "the bubble grows from its tail")
assert.match(css, /\.rs-(cta|task|mood|ic):active\{transform:scale\(\.9[4-8]\)\}/, "pressables give press feedback")
assert.match(src, /role="checkbox" aria-checked=\{done\[i\]\}/, "tasks are real checkboxes")
assert.match(src, /className="rs-notes-l" aria-live="polite"/, "new roasts are announced")

// ---- motion helpers ---------------------------------------------------------
const { damp, clamp01, stagger, moodFor } = await liftRegion(src, "motion helpers")
const step = (x, dt) => x + (1 - x) * damp(dt, 0.32)
assert.ok(Math.abs(step(0, 0.032) - step(step(0, 0.016), 0.016)) < 1e-12, "damping is frame-rate independent")
assert.equal(damp(-1, 0.3), 0, "negative dt never moves")
assert.equal(clamp01(-2), 0)
assert.equal(clamp01(3), 1)
assert.equal(stagger(0, 0, 4, 0.4), 0)
assert.equal(stagger(1, 3, 4, 0.4), 1, "the last item finishes at the end of the run")
assert.ok(stagger(0.3, 0, 4, 0.4) > stagger(0.3, 3, 4, 0.4), "earlier items lead")
assert.equal(stagger(0.5, 0, 1, 0.4), 1, "a single item is not divided by zero")
assert.equal(moodFor(1, 4, "tick"), "proud")
assert.equal(moodFor(0, 4, "untick"), "furious")
assert.equal(moodFor(0, 4, "none"), "grumpy")
assert.equal(moodFor(2, 4, "none"), "skeptic")
assert.equal(moodFor(4, 4, "none"), "proud", "everything done stays proud")

// ---- copy -----------------------------------------------------------------
for (const c of ["Client 1", "Client 2", "Client 3"]) assert.ok(src.includes(c), "placeholder " + c)
for (const c of ["Project 01", "Project 02"]) assert.ok(src.includes(c), "placeholder " + c)
assert.match(src, /name = "Kedhareswer"/, "the page is about Kedhareswer")
assert.doesNotMatch(
  (src + readme + demo).replace("-apple-system", ""), // the system font stack is not a brand mention
  /\b(framer|iOS 2\d|App Store|apple|siri|spotlight|dynamic island|discord|telegram|glaciers?)\b|Talk to it\. Point at it|excuse now|5 tasks not 50|on-device intelligence/i,
  "no reference identifiers or lifted lines",
)
assert.match(readme, /its job:[\s\S]*its job:[\s\S]*its job:/i, "each interaction states its job in the README")
console.log("roast-sticker-template: ok")
