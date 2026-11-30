// Runnable check for components/glyph-fan-motion-template: the icon→letter schedule, the fan's slot wrap,
// and the install-safety rules.
// Run: node tests/glyph-fan-motion-template.test.mjs
//
// What breaks silently here: a CSS selector that leaks out of .gf-root, a percentage height, a picture the
// component asks for that was never put in dev/public, two headline letters turning at once (the row jumps),
// a card that teleports across the fan on screen, an upscaled layer, or copy that names the reference.
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "glyph-fan-motion-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit: " + statSync(file).size)
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")

assert.match(demo, /from "@\/components\/ui\/glyph-fan-motion-template"/, "demo imports the installed path")
assert.match(demo, /email="kedhareswer\.12110626@gmail\.com"/, "the demo passes his address")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /\["--gf-h" as string\]: height/, "the root takes the height prop")
assert.match(src, /email \? "mailto:" \+ email : "#gf-notes"/, "without an address, contact links stay on the page")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug output left in")
const urls = [...(src + demo).matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]).filter((u) => !u.startsWith("http://www.w3.org/2000/svg"))
assert.deepEqual([...new Set(urls)], ["https://kedhar-components.pages.dev/glyph-fan-motion-template/"], "the only URL is the pictures' base")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime and skips the intro")
assert.match(src, /const intro = playIntro && !reduce/, "no intro under reduced motion")

// no reference identifiers: the original's studio, people, products or copy
for (const bad of [/animate\s?it/i, /stories in motion/i, /game ?boy/i, /nintendo/i, /daniel foster/i, /olivia chen/i, /marcus reed/i, /sofia alvarez/i, /ethan walker/i,
  /frameflow/i, /luma studio/i, /pixel union/i, /motionly/i, /nova labs/i, /from concept/i, /not just visuals/i, /real products that run/i, /view collections/i, /dribbble|behance|webflow/i]) {
  assert.doesNotMatch(src + readme + demo, bad, "no reference identifiers: " + bad)
}
// quotes are from Client 1…5
assert.match(src, /<b>Client \{i \+ 1\}<\/b>/, "testimonials are signed Client 1…5")

// every picture the component asks for exists locally (the dev server serves dev/public in place of the site)
const pics = new Set([
  ...[...src.matchAll(/id: "([a-z]+)", alt:/g)].map((m) => "card-" + m[1] + ".webp"),
  ...[...src.matchAll(/src: "([a-z-]+\.webp)"/g)].map((m) => m[1]),
  ...[...src.matchAll(/base \+ "([a-z-]+\.webp)"/g)].map((m) => m[1]),
])
assert.equal([...pics].filter((p) => p.startsWith("card-")).length, 8, "eight card pictures")
assert.ok(pics.has("device.webp"), "the device cut-out")
for (const p of pics) assert.ok(existsSync(new URL("../dev/public/" + slug + "/" + p, import.meta.url)), "missing dev/public/" + slug + "/" + p)
for (const m of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/" + slug + "/" + m, import.meta.url)), "missing media/" + slug + "/" + m)

// ---- CSS ------------------------------------------------------------------
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt)
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /\.gf-root img\{max-width:none/, "guards Preflight's img max-width")
assert.match(css, /\.gf-root\{[^}]*width:100%;/, "the root claims the full width: 21st centres demos in a flex box")
assert.match(css, /\.gf-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.doesNotMatch(css, /\.gf-root (a|button|h1|h2|p|ul|li)[,{]/, "no bare element resets")
assert.doesNotMatch(css, /(^|[}"])\s*(\*|body|html|:root)\s*[{,]/, "no global resets")
// every selector in the CSS string is scoped under a .gf- class (or is an at-rule)
const body = css.replace(/^const CSS =\s*/, "").replace(/"\s*\+\s*\n?\s*(\/\*[^*]*\*\/\s*)?"/g, "").replace(/"\s*\+\s*(FONT|PAPER)\s*\+\s*"/g, "x")
let rules = 0
for (const m of body.matchAll(/(?:^|\})([^{}@]+)\{/g)) {
  const sels = m[1].replace(/^"/, "").split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean)
  for (const s of sels) {
    if (/^(from|to|\d+%)$/.test(s)) continue
    assert.match(s, /^\.gf-/, "selector escapes .gf-: " + s)
    rules++
  }
}
assert.ok(rules > 60, "parsed the CSS rules: " + rules)

// never enlarge a layer with transform: scale above 1 (Chrome rasterises at layout size)
for (const m of src.matchAll(/scale\(([\d.]+)\)/g)) assert.ok(parseFloat(m[1]) <= 1, "scale above 1: " + m[0])
assert.match(src, /put\(panel, "width"/, "the sky panel is laid out at its size, not scaled")
assert.match(src, /put\(dev, "width"/, "the device is laid out at its size, not scaled")
assert.match(src, /const k = reduce \|\| first \? 1 : 1 - Math\.pow\(1 - 0\.13, dt \/ 16\.7\)/, "scroll input is eased, frame-rate independent")

// ---- the schedule and the fan, run for real --------------------------------
const region = src.slice(src.indexOf("// #region schedule"), src.indexOf("// #endregion"))
const js = stripTypeScriptTypes(region)
const { schedule, fanSlot, SCHEDULE } = new Function(js + "; return { schedule, fanSlot, SCHEDULE }")()

for (const text of ["Interfaces in Motion", "Ideas in Motion", "A", "Two  spaces"]) {
  const chars = Array.from(text)
  const { popAt, morphAt, introEnd } = schedule(chars)
  assert.equal(popAt.length, chars.length, "a pop time per slot: " + text)
  const letters = chars.map((c, i) => i).filter((i) => chars[i] !== " ")
  // letters turn strictly left to right, one at a time, with a gap
  for (let k = 1; k < letters.length; k++) assert.ok(morphAt[letters[k]] - morphAt[letters[k - 1]] >= 300, "letters turn one at a time: " + text)
  // every icon is on screen before it turns, and pops at or after the plane lands
  for (const i of letters) {
    assert.ok(popAt[i] >= SCHEDULE.pop0, "nothing pops before the plane lands")
    assert.ok(morphAt[i] - popAt[i] >= 300, "icon " + i + " is seen before it turns: " + text)
  }
  // a space opens just after the letter before it
  chars.forEach((c, i) => { if (c === " " && i > 0) assert.ok(popAt[i] > morphAt[i - 1] || chars[i - 1] === " ", "space " + i + " opens after its letter") })
  assert.ok(introEnd >= Math.max(...morphAt), "intro ends after the last letter")
}
// the headline types in about the reference's time (6.5 s for 17 letters)
{ const c = Array.from("Interfaces in Motion"); const { morphAt } = schedule(c); assert.ok(Math.max(...morphAt) < 9500, "types within ~9.5 s") }

// the fan wraps only off-screen: slots stay in [-4, 4) and a step of the turn moves each card by that step
for (let start = -4; start < 4; start++) {
  let prev = fanSlot(start, 0)
  for (let off = 0.05; off <= 3; off += 0.05) {
    const s = fanSlot(start, off)
    assert.ok(s >= -4 && s < 4, "slot in range")
    if (Math.abs(s - prev) > 0.2) assert.ok(prev < -3.8 && s > 3.7, "a card only wraps from the far left to the far right")
    prev = s
  }
}
assert.equal(fanSlot(0, 0), 0)
assert.equal(fanSlot(-4, 0.5), 3.5, "leaving the left end re-enters on the right")

console.log("glyph-fan-motion-template: ok (" + rules + " CSS rules checked)")
