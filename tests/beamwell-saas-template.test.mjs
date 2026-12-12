// Runnable check for components/beamwell-saas-template: install safety, the preloader's morph maths, the tour's
// scroll maths and the copy.
// Run: node tests/beamwell-saas-template.test.mjs
//
// What breaks silently here: a CSS selector that leaks out of .bw-root, palette vars set inline (then the ?dark
// override can't win), a mouth curve whose shape changes command count (the morph snaps instead of easing), a
// counter that never reaches 100 (the loader never leaves), a badge smile that is not the loader's grin, a tour wipe that
// goes backwards, damping that stalls short of its target, or copy that names the reference or a real person.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "beamwell-saas-template"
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

assert.match(demo, /from "@\/components\/ui\/beamwell-saas-template"/, "demo imports the installed path")
assert.match(demo, /height=\{\d+\}/, "the demo uses a px height (100svh renders huge in 21st's preview)")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /className="bw-hero bw-field" style=\{\{ minHeight: height, "--bw-hh"/, "the hero takes the height prop")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]).filter((u) => !u.startsWith("http://www.w3.org/"))
assert.deepEqual(urls.sort(), [
  "https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Hanken+Grotesk:wght@400;500;600&family=Noto+Serif+Display:wdth,wght@62.5..100,300..700&display=swap",
  "https://kedhar-components.pages.dev/beamwell-saas-template/",
].sort(), "only the fonts and our own picture folder are fetched")
assert.doesNotMatch(demo, /https?:\/\//, "the demo is self-contained")
assert.match(src, /cancelAnimationFrame\(raf\)/, "loops are cancelled on unmount")
assert.match(src, /io\.disconnect\(\)/, "observers are released")
assert.match(src, /removeEventListener\("pointermove"/, "pointer listeners are removed")
assert.match(src, /window\.clearInterval\(id\)/, "the stories timer is cleared")
assert.match(src, /e\.key === "Escape"\) finish\(\)/, "Escape skips the intro")
assert.match(src, /sessionStorage\.setItem\("bw-intro", "1"\)/, "the intro plays once per visit")
assert.match(src, /style=\{\{ maxWidth: "none", \.\.\.style \}\}/, "pictures are safe from Preflight's max-width")
for (const m of src.matchAll(/name="([a-z0-9-]+)"/g)) assert.ok(new RegExp('"?' + m[1] + '"?: \\[\\d+, \\d+\\]').test(src), "intrinsic size listed for " + m[1])

const css = src.slice(src.indexOf("const CSS ="))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /:where\(\.dark\) \.bw-root\{--bw-f-a:/, "a dark palette for the ?dark check")
assert.match(css, /\.bw-root\{--bw-f-a:#7f6d59;/, "the palette lives in the scoped CSS")
assert.doesNotMatch(src.slice(0, src.indexOf("const CSS =")), /"--bw-(f-a|f-b|f-c|paper|ink|ivory|card|soft|line)"/, "palette vars are never inline")
assert.match(css, /\.bw-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.match(css, /\.bw-root\{[^}]*box-sizing:border-box;width:100%/, "the root sizes itself even without Preflight")
assert.match(css, /\.bw-root \*,\.bw-root \*::before,\.bw-root \*::after\{box-sizing:border-box\}/, "children size themselves without Preflight")
assert.match(css, /@media \(max-height:520px\) and \(min-width:560px\)\{\.bw-nav-in\{justify-content:flex-end/, "in 21st's short frame the logo leaves the top-left corner")
let rules = 0
const body = css.replace(/^const CSS =\s*/, "").replace(/\/\*[^*]*\*\//g, "")
for (const m of body.matchAll(/(?<=^|[{}"])\s*([^{}"+]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^(\.bw-|:where\(\.dark\) \.bw-)/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 150, "the scope check saw real rules, saw " + rules)
assert.doesNotMatch(src, /data-reveal\b/, "reveal hooks use our own attribute")

// ---- type scale --------------------------------------------------------------
const sizes = new Set([...css.matchAll(/font-size:([^;}]+)/g)].map((m) => m[1]))
assert.deepEqual([...sizes].sort(), ["var(--bw-f1)", "var(--bw-f2)", "var(--bw-f3)", "var(--bw-f4)", "var(--bw-f5)"], "five named type sizes, no stray ones")
assert.doesNotMatch(src, /<p className="bw-meta[^"]*">[^<]*<\/p>\s*<h[12]/, "no eyebrow label above a heading")
assert.equal((src.match(/"bw-btn-stone[" ]/g) || []).length, 3, "the stone CTA appears only in the hero, the featured plan and the close")

// ---- motion maths -------------------------------------------------------------
const M = await liftRegion(src, "motion")
const { clamp01, damp, easeInOut, mixCurve, curveD, MOUTH_FLAT, MOUTH_FROWN, MOUTH_GRIN, BADGE_MOUTH, mouthAt, placeMouth, counterAt, pinProgress, wipeAt, sceneAt, digitsOf } = M
assert.equal(clamp01(-1), 0)
assert.equal(clamp01(2), 1)
assert.ok(Math.abs(damp(0, 1, 0.032, 0.5) - damp(damp(0, 1, 0.016, 0.5), 1, 0.016, 0.5)) < 1e-12, "damping is frame-rate independent")
assert.equal(easeInOut(0), 0)
assert.equal(easeInOut(1), 1)
for (const c of [MOUTH_FLAT, MOUTH_FROWN, MOUTH_GRIN]) assert.equal(c.length, 8, "every mouth is one cubic")
assert.deepEqual(mouthAt(0), MOUTH_FLAT, "the mood starts flat")
assert.deepEqual(mouthAt(1), MOUTH_GRIN, "and ends on the grin")
assert.ok(mouthAt(0.32)[1] > mouthAt(0.32)[3], "a frown on the way (ends lower than the middle)")
assert.ok(MOUTH_GRIN[3] > MOUTH_GRIN[1], "the grin curves down in the middle")
for (let t = 0; t <= 1; t += 0.01) assert.match(curveD(mouthAt(t)), /^M[-\d. ]+C[-\d. ]+$/, "the path keeps one M and one C at every frame")
const placed = placeMouth(MOUTH_GRIN, 50, 60, 32)
assert.equal(placed[0], 50 + (MOUTH_GRIN[0] - 100) / 2, "placing the mouth scales about the ring's centre")
// the hand-off: the badge smile is the loader's grin, scaled into the badge's 100 × 100 frame
assert.deepEqual(BADGE_MOUTH, placeMouth(MOUTH_GRIN, 50, 46, 22), "the badge smile is the grin's shape")
assert.ok(BADGE_MOUTH.every((v) => v > 0 && v < 100), "the smile sits inside the badge")
assert.match(src, /mouth: BADGE_MOUTH\.map\(/, "the loader aims the grin at the badge's measured box")
assert.match(src, /<path d=\{curveD\(BADGE_MOUTH\)\} \/>/, "the badge draws that same curve")
assert.equal(counterAt(0, 2.3), 0)
assert.equal(counterAt(2.3, 2.3), 100, "the counter reaches 100, which starts the exit")
for (let t = 0.05; t <= 2.3; t += 0.05) assert.ok(counterAt(t, 2.3) >= counterAt(t - 0.05, 2.3), "the counter never goes back")
assert.equal(pinProgress(0, 3000, 900), 0, "pin starts at 0")
assert.equal(pinProgress(-2100, 3000, 900), 1, "and ends at 1")
assert.equal(pinProgress(100, 900, 900), 0, "an unpinned stage never divides by zero")
for (let p = 0.01; p <= 1; p += 0.01) for (const i of [1, 2]) assert.ok(wipeAt(p, i, 3) >= wipeAt(p - 0.01, i, 3), "wipes only go forward")
assert.equal(sceneAt(0, 3), 0)
assert.equal(sceneAt(1, 3), 2)
assert.ok(wipeAt(1, 2, 3) === 1 && wipeAt(0.4, 2, 3) === 0, "the last plate wipes in late, and fully")
assert.deepEqual(digitsOf(9, 2), [0, 9])
assert.deepEqual(digitsOf(31, 2), [3, 1])
assert.match(src, /Math\.abs\(v - t\) < 0\.0015 \? t : v/, "damping snaps home instead of stalling short of the target")
assert.match(src, /if \(exitAt < 0 && n >= 100\)/, "the exit starts on the frame the counter first reads 100")

// ---- copy -----------------------------------------------------------------
assert.match(src, /Client 1[\s\S]*Client 2[\s\S]*Client 3/, "placeholder clients")
assert.match(src, /email = "hello@example\.com"/, "placeholder email")
assert.match(src, /Template by Kedhareswer/, "footer credit")
assert.doesNotMatch(src + readme + demo, /\b(framer|pinterest|infectious|instagram)\b/i, "no reference identifiers or lifted lines")
assert.match(readme, /its job:[\s\S]*its job:[\s\S]*its job:/i, "each interaction states its job in the README")
assert.match(readme, /Noto Serif Display[\s\S]*Instrument Serif/, "README records the font match and its runner-up")
console.log("beamwell-saas-template: ok")
