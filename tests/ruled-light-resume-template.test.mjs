// Runnable check for components/ruled-light-resume-template: install safety and the sheet's pure logic.
// Run: node tests/ruled-light-resume-template.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "ruled-light-resume-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

const imports = [...src.matchAll(/^import[\s\S]*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react only")
assert.doesNotMatch(src, /@\/components\/ui\//, "self-contained: never imports another component")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
const entry = tpl.templates.find((t) => t.slug === slug)
assert.ok(entry && entry.cover, "templates.json entry with a cover")
statSync(new URL("../" + entry.cover, import.meta.url))
statSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url))
statSync(new URL("../media/" + slug + "/listing.md", import.meta.url))

assert.match(demo, /height="min\(100svh, 900px\)"/, "the demo has a bounded height")
assert.match(compact, /height="420px"/, "the compact demo fits 21st's preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /props\.height \?\? "100svh"/, "height defaults to a definite length")
assert.doesNotMatch(src + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo + compact, /use(Ref|State|Memo|Callback|Reducer|Context|LayoutEffect)</, "no generic hook type arguments")
assert.doesNotMatch(src, /useLayoutEffect/, "no layout effects")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.match(src, /"--color-background": "#f7f4ed"/, "fixed palette on the root")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
assert.doesNotMatch(src, /sessionStorage|localStorage/, "no visit gate: the intro always plays")
assert.doesNotMatch(src, /<img|<video/, "no media to guard")
assert.doesNotMatch(src, /Pinterest|Instagram|Threads|Framer|Dribbble|Behance/i, "no reference identifiers")
assert.doesNotMatch(src, /Jess|Wang|Lyft|Raya|Primer|Duet|milkjuus|superpower/i, "nothing from the reference sheet")
for (const t of ["Kedhareswer", "DiligenceVault", "Lovely Professional University", "21st.dev", "kedhar.pages.dev"]) assert.ok(src.includes(t), "copy: " + t)
assert.doesNotMatch(src, /\+91|93989/, "no phone number in a public file")
assert.match(readme, /Save PDF/, "the README covers the print path")

const css = src.slice(src.indexOf("const CSS = ["), src.indexOf("function RichText"))
assert.ok(css.length > 6000, "found the CSS blocks")
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, template holes or @import in the CSS")
assert.doesNotMatch(css, /ease-in[^-]/, "never ease-in")
assert.doesNotMatch(css, /scale\(0\)/, "nothing scales from zero")
assert.doesNotMatch(css, /(^|["},])\s*(\*|body|html|:root)\s*\{/, "no bare global resets")
assert.match(css, /scrollbar-width:none/, "no scrollbar stripe")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(css, /@container rlr \(max-width:759px\)/, "lays out from its own width, not the viewport's")
assert.doesNotMatch(css, /@media \((min|max)-width/, "no viewport breakpoints")
let rules = 0
for (const m of css.matchAll(/^\s*"([^"{}@]+)\{/gm)) {
  const sel = m[1].trim()
  if (sel === "from" || sel === "to") continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".rlr-")), "unscoped selector: " + sel)
}
assert.ok(rules > 90, "the scope check saw real rules, saw " + rules)
assert.match(src, /frame\.srcdoc = html/, "printing happens in a private frame")
assert.doesNotMatch(src, /@media print/, "the host page is never print-styled")
assert.match(src, /@page\{size:A4;margin:0\}/, "A4 sheet")

const L = await liftRegion(src, "rlr-logic")
assert.ok(!("MODES" in L) && !/Gist|data-mode|rlr-seg/.test(src), "no reading-depth switch: Skim is the page")
assert.doesNotMatch(src, /rlr-mark|Replay the intro|pointermove/, "no replay mark, no light chasing the pointer")
assert.equal(L.clamp01(-2), 0)
assert.equal(L.clamp01(3), 1)
assert.equal(L.damp(0, 1, 8, 0), 0)
assert.ok(Math.abs(L.damp(0, 1, 8, 2) - 1) < 1e-6, "damp settles")
assert.equal(L.words("  one two\nthree  "), 3)
assert.equal(L.words(""), 0)
const rich = ["Built ", ["a thing"], " and ", ["another one"], "."]
assert.equal(L.richText(rich), "Built a thing and another one.")
assert.equal(L.richMarks(rich), "a thing another one")
assert.ok(!("levelOf" in L) && !/rlr-tog|rlr-plus|aria-expanded/.test(src), "no + toggles: every entry reads skimmed")
assert.deepEqual(L.asRich("plain"), ["plain"])
assert.equal(L.lineText([["CGPA"], " 7.74"]), "CGPA 7.74")
assert.equal(L.pad3(4), "004")
assert.equal(L.pad3(42), "042")
assert.equal(L.pad3(100), "100")
// the light flows left to right and always covers the sheet
for (const off of [0, 1, 719, 720, 1439, 5000.5, -30]) {
  const x = L.flowX(off, 720)
  assert.ok(x >= -720 && x < 0, "band covers the sheet at " + off + ": " + x)
}
assert.ok(L.flowX(10, 720) > L.flowX(0, 720), "it travels right")
assert.equal(L.flowX(5, 0), 0)
assert.ok(L.FLOW.hover > 1.5 && L.FLOW.speed > 0 && L.FLOW.fade < 1, "the pointer quickens it; scrolling only settles it")
assert.match(src, /pointerenter/, "the pointer is read as presence, not position")
// scrolling stays smooth: the drift runs on the compositor, on its own layers, with no backdrop re-blur
assert.match(src, /\.animate\(frames\(\)/, "the light drifts as a compositor animation")
assert.match(src, /\.rlr-band\{[^}]*will-change:transform/, "each band is its own layer")
assert.doesNotMatch(src, /backdrop-filter/, "no backdrop blur over the moving light")
assert.doesNotMatch(src, /stroke-dashoffset \.25s/, "the reading ring follows scroll directly")
assert.equal(L.escapeHtml('<a b="c">&'), "&lt;a b=&quot;c&quot;&gt;&amp;")

// the intro: rules lead, words follow, top of the sheet first
assert.ok(L.INTRO.load < L.INTRO.lineAt && L.INTRO.lineAt < L.INTRO.textAt && L.INTRO.textAt + L.INTRO.textSpread + 850 <= L.INTRO.end + 400, "count, then rules, then words")
assert.equal(L.revealDelay("line", 0, 0), L.INTRO.lineAt)
assert.ok(L.revealDelay("line", 1, 0) > L.revealDelay("line", 0, 0), "rules draw top to bottom")
assert.ok(L.revealDelay("text", 0, 0) > L.revealDelay("line", 0, 0) + 300, "words set after the rules have started")
assert.ok(L.revealDelay("text", 0.9, 0) > L.revealDelay("text", 0.1, 0))
assert.equal(L.revealDelay("line", 0.5, 9000), 0, "a rule scrolled in later draws at once")
assert.equal(L.revealDelay("text", 0.5, 9000), 140, "and its words follow it")

// the shipped copy: every entry has phrases for the highlighter
const data = src.slice(src.indexOf("const DEFAULT: ResumeContent = "), src.indexOf("// #region rlr-logic")).replace("const DEFAULT: ResumeContent = ", "return ")
const content = new Function(data)()
for (const sec of content.sections) for (const e of sec.entries) {
  assert.ok(!("gist" in e), "no gist copy left: " + e.title)
  assert.ok(e.body.some((p) => typeof p !== "string"), "every entry has a marked phrase for Skim: " + e.title)
}
assert.ok(L.lineText(content.profile).includes("background in AI and machine learning"), "profile from his site")
const marked = (l) => typeof l !== "string" && l.some((p) => typeof p !== "string")
assert.ok(marked(content.profile), "the profile is highlighted too")
for (const e of content.education) assert.equal(e.lines.filter(marked).length, 2, "every school marks its qualification and its score: " + e.school)
assert.ok(content.skills.every((s) => s.items.some(marked)), "every skill group has a highlight")
assert.ok(content.certs.every((c) => marked(c.name)), "every certificate name is highlighted alike")
assert.ok(!/Bengaluru/.test(data), "no Bengaluru")
assert.match(data, /237 open-source UI and motion components/, "21st count from the live profile")
assert.match(data, /10M views/, "21st views from the live profile")
assert.doesNotMatch(src, /rlr-save:hover\{[^}]*background-color:var\(--color-foreground\)/, "Save PDF hover is the gradient, not black")
assert.ok(!("creed" in content) && !("edition" in content), "no invented creed or edition")
console.log("ruled-light-resume-template: ok")
