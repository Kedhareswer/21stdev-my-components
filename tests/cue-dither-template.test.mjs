// Runnable check for components/cue-dither-template: install safety and the print engine's pure logic.
// Run: node tests/cue-dither-template.test.mjs
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "cue-dither-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// install safety
const imports = [...src.matchAll(/^import[\s\S]*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react only")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const templates = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.ok(templates.templates.some((t) => t.slug === slug), "listed in scripts/templates.json")
assert.match(demo, /height="720px"/, "the demo has a px height")
assert.match(compact, /height="420px"/, "the compact demo fits 21st's preview frame")
assert.match(readme, /Google Fonts/, "the README says where the fonts come from")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /props\.height \?\? "100svh"/, "height defaults to a definite length")
assert.doesNotMatch(src + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo + compact, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion/, "reduced motion is honoured")
assert.doesNotMatch(src, /sessionStorage|localStorage/, "no visit gate: the intro always plays")
assert.match(src, /Skip intro/, "the intro can be skipped")
assert.match(src, /maxWidth: "none"/, "canvases are guarded against Preflight")
assert.doesNotMatch(src, /https?:\/\/(?!fonts\.googleapis\.com|21st\.dev\/@kedhareswer|kedhar-components\.pages\.dev\/cue-dither-template\/)/, "no asset or link hosts beyond the fonts, his profile and his own image folder")
assert.match(src, /img\.crossOrigin = "anonymous"|im\.crossOrigin = "anonymous"/, "photos load with CORS so the canvas can read them")
assert.match(src, /PHOTO_SITE \+ "hills-dawn\.webp"/, "dawn photo default")
assert.match(src, /PHOTO_SITE \+ "field-clouds\.webp"/, "meadow photo default")
for (const f of ["hills-dawn.webp", "field-clouds.webp"]) assert.ok(existsSync(new URL("../dev/public/cue-dither-template/" + f, import.meta.url)), "photo shipped with the site: " + f)
assert.doesNotMatch(src + readme, /\bCaret\b/, "no reference brand (lower-case cd-caret is the typing cursor)")
assert.doesNotMatch(src + readme, /Supabase|Firebase|\bNeon\b|\bZoom\b|Slack|Notion|Salesforce|Okta|Combinator|Framer|Landbook|At Your Side/i, "no reference identifiers")
for (const t of ["Client 1", "Client 2", "Client 3", "Project 01", "Project 02", "Kedhareswer"]) assert.ok(src.includes(t), "copy: " + t)

// the scoped stylesheet
const css = src.slice(src.indexOf("const CSS = ["), src.indexOf('].join("\\n")'))
assert.ok(css.length > 8000, "found the CSS block")
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, template holes or @import in the CSS")
assert.doesNotMatch(css, /ease-in[^-]/, "never ease-in")
assert.doesNotMatch(css, /scale\(0\)/, "nothing scales from zero")
assert.doesNotMatch(css, /(^|["},])\s*(\*|body|html|:root)\s*\{/, "no bare global resets")
assert.doesNotMatch(css, /transform:none/, "an active state never erases a base transform")
assert.match(css, /\.cd-root,\.cd-root :where\(\*,\*::before,\*::after\)\{box-sizing:border-box\}/, "box sizing is scoped, so it holds without Tailwind")
assert.match(css, /container-type:inline-size/, "the root is a container, so it lays out by its own width")
assert.match(css, /"\.cd-root\{width:100%;/, "an inline-size container has no content width: without width:100% it collapses to 0 in a centring parent (21st's capture rendered blank)")
assert.match(css, /image-rendering:pixelated/, "prints stay crisp when scaled")
for (const line of css.split("\n")) {
  const m = line.match(/^\s*"([^"{]+)\{/)
  if (!m) continue
  const s = m[1].trim()
  if (s.startsWith("@")) continue
  for (const part of s.replace(/\([^()]*\)/g, "()").split(",")) assert.ok(/^\.cd-/.test(part.trim()), "rule is scoped to the piece: " + s)
}

// structure
assert.match(src, /aria-pressed/, "question chips and tabs expose their state")
assert.match(src, /clipPath/, "the intro closes the print with a clip-path window (a huge box-shadow mat stalled the GPU)")
assert.doesNotMatch(src, /boxShadow: "0 0 0 \d{3,}px/, "no giant box-shadow mat")
assert.match(src, /IntersectionObserver/, "off-screen prints stop repainting")
assert.match(src, /mailto:/, "the CTA mails him")

// the print engine's logic
const L = await liftRegion(src, "logic")

// Bayer: every threshold appears exactly once per 8x8 tile, and tiles repeat
const seen = new Set()
for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) seen.add(L.bayer(x, y))
assert.equal(seen.size, 64, "8x8 thresholds are a permutation")
for (const t of seen) assert.ok(t > 0 && t < 1, "threshold in (0, 1)")
assert.equal(Math.min(...seen), 0.5 / 64)
assert.equal(Math.max(...seen), 63.5 / 64)
assert.equal(L.bayer(3, 5), L.bayer(11, 13), "the tile repeats")
// neighbours are far apart in order: that is what makes the dissolve look like a print, not a wipe
assert.ok(Math.abs(L.bayer(0, 0) - L.bayer(1, 0)) >= 0.25 && Math.abs(L.bayer(0, 0) - L.bayer(0, 1)) >= 0.25, "neighbours switch on at different times")

// quantise
assert.equal(L.quant(0, 4, 0.5), 0)
assert.equal(L.quant(1, 4, 0.5), 1)
assert.equal(L.quant(-1, 4, 0.5), 0, "clamped below")
assert.equal(L.quant(2, 4, 0.5), 1, "clamped above")
assert.equal(L.quant(0.5, 3, 0.2), 0.5, "exact level stays")
for (const c of [0.1, 0.37, 0.62, 0.9]) {
  const lv = 5
  const v = L.quant(c, lv, 0.5)
  assert.ok(Number.isInteger(Math.round(v * (lv - 1) * 1e9) / 1e9), "lands on a level")
  // averaging over every threshold reproduces the input: the dither keeps the tone
  let sum = 0
  for (const t of seen) sum += L.quant(c, lv, t)
  assert.ok(Math.abs(sum / 64 - c) < 1 / 64 + 1e-9, "tone kept for " + c)
}

// easing
assert.equal(L.clamp(5, 0, 3), 3)
assert.equal(L.easeOut(0), 0)
assert.equal(L.easeOut(1), 1)
assert.equal(L.easeInOut(0.5), 0.5)
assert.ok(L.easeOut(0.2) > 0.2, "ease-out starts fast")

// intro clock: beats in order, the window closes after the print refines, typing after the close
const I = L.INTRO
assert.ok(I.reveal < I.refineEnd, "reveal before the refine ends")
assert.ok(I.matStart < I.matEnd, "the close has length")
assert.ok(I.matStart >= I.reveal + 600, "the window does not close on a coarse print")
assert.ok(I.ready > I.matStart && I.ready < I.matEnd, "the headline rises while the window closes")
assert.ok(I.typing >= I.matEnd, "the card types once the window has landed")
assert.ok(I.matEnd <= 4000, "the whole intro is under 4 s")

// refine: coarse to fine, never going back
let last = L.refineAt(0)
assert.equal(last.cell, 18)
for (let ms = 0; ms <= 4000; ms += 20) {
  const r = L.refineAt(ms)
  assert.ok(r.cell <= last.cell && r.levels >= last.levels, "monotone at " + ms)
  last = r
}
assert.equal(L.refineAt(I.refineEnd).cell, 3, "the hero settles at cell 3")
assert.equal(L.refineAt(I.refineEnd).levels, 8)

// statement fill: every word dim at the start, every word lit at the end, in reading order
const n = 12
for (let i = 0; i < n; i++) {
  assert.equal(L.wordFill(0, i, n), 0.26)
  assert.equal(L.wordFill(1, i, n), 1)
  assert.ok(L.wordFill(0.5, i, n) >= L.wordFill(0.5, i + 1, n), "earlier words fill first")
}

// typing
assert.equal(L.typed("hello", 0, 40), "")
assert.equal(L.typed("hello", 50, 40), "he")
assert.equal(L.typed("hello", 10_000, 40), "hello")
assert.equal(L.typed("hello", -100, 40), "")

console.log("cue-dither-template: ok")
