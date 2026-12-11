// Install-safety, copy and accordion checks for components/plush-desk-faq.
// Run: node tests/plush-desk-faq.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "plush-desk-faq"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const code = src.slice(0, src.indexOf("// #region art")) // everything but the inline WebP

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
for (const d of [demo, compact]) {
  assert.match(d, /from "@\/components\/ui\/plush-desk-faq"/, "demo imports the installed path")
  assert.match(d, /height="\d+px"/, "demo uses a px height")
}
assert.match(demo, /height="720px"/, "main demo is 720px tall")
assert.match(compact, /height="420px"/, "compact demo fits 21st's preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function PlushDeskFaq\(/, "default export")
assert.doesNotMatch(code + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(code + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(code, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(code, /height = "100svh"/, "height defaults to a definite length")
assert.match(code, /style=\{\{ height, background: "#2f6ff0", color: "#14172a", \.\.\.style \}\}/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit, art included (" + Buffer.byteLength(src) + ")")
const imgs = [...code.matchAll(/<img [^>]*>/g)].map((m) => m[0])
assert.equal(imgs.length, 3, "one base frame and two pose strips")
for (const i of imgs) {
  assert.match(i, /style=\{\{ maxWidth: "none" \}\}/, "Preflight cannot shrink the mascot")
  assert.match(i, /width=\{ART_W\} height=\{(ART_H|STRIP_H)\}/, "explicit width and height")
  assert.match(i, /alt=""/, "decorative art")
}
assert.match(code, /const ART_W = 497\nconst ART_H = 580\nconst STRIP_H = 332/, "frame sizes match the encoded art")
// the inline art is real WebP
for (const k of ["FUR", "M0", "M1", "M2"]) {
  const m = src.match(new RegExp("const " + k + ' = "data:image/webp;base64,([^"]+)"'))
  assert.ok(m, k + " is inline WebP")
  const b = Buffer.from(m[1], "base64")
  assert.equal(b.subarray(0, 4).toString(), "RIFF", k + " RIFF header")
  assert.equal(b.subarray(8, 12).toString(), "WEBP", k + " WEBP header")
}
assert.match(code, /FONT_HREF = "https:\/\/fonts\.googleapis\.com\/css2\?family=Newsreader/, "Newsreader + Figtree from Google Fonts")

// no reference identifiers or lifted copy
const REFERENCE = [/polu/i, /answer all your/i, /start a claim/i, /documents do i need/i, /track the status/i, /happens after i submit/i,
  /speak to a/i, /claims specialist/i, /information protected/i, /types of insurance/i, /insurance/i, /\bclaims?\b/i, /dribbble/i, /pinterest/i]
for (const re of REFERENCE) assert.doesNotMatch(code + demo + compact + readme, re, "reference copy or identifier: " + re)
assert.match(code, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(code, /Client 1/, "Client placeholders")
assert.match(code, /Project\\u00a001/, "Project placeholders")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^\d+%$/.test(sel)) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".pdf-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 50, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.pdf-root\{position:relative;box-sizing:border-box;width:100%;overflow:hidden;isolation:isolate;container-type:size;container-name:pdf;/, "root is border-box, states its width and is the size container")
assert.match(flat, /\.pdf-img\{[^}]*max-width:none/, "img rule guards Preflight too")
assert.match(flat, /\.pdf-a\{display:grid;grid-template-rows:0fr;transition:grid-template-rows \.72s cubic-bezier\(\.6,0,\.2,1\)\}/, "height opens on an in-out curve, not a snap")
assert.match(flat, /\.pdf-item\.is-open \.pdf-a\{grid-template-rows:1fr\}/, "open row grows to its answer")
assert.match(flat, /\.pdf-item\.is-open \.pdf-at\{opacity:1;translate:0 0;transition:opacity \.5s ease \.26s/, "answer rises in after the row starts opening")
assert.match(flat, /\.pdf-item\.is-open \.pdf-pm::after\{rotate:0deg\}/, "plus becomes a minus")
assert.match(flat, /\.pdf-strip\{visibility:hidden\}/, "pose strips are cut in, never crossfaded")
assert.doesNotMatch(flat, /\.pdf-strip[^{]*\{[^}]*opacity/, "no opacity crossfade between poses")
assert.match(flat, /\.pdf-panel\{opacity:0;transition:opacity \.45s ease/, "card fades in before its text")
assert.match(flat, /padding:clamp\(28px,8cqh,66px\) clamp\(28px,5\.2cqw,73px\) clamp\(28px,8cqh,66px\)/, "equal padding above and below, as in the reference")
assert.match(flat, /@container pdf \(min-width:760px\) and \(min-height:521px\)\{\.pdf-panel\{top:var\(--pt,12px\);translate:-50% 22px\}/, "the wide query owns the anchored translate, so measuring never starts a slide")
assert.doesNotMatch(src, /is-top/, "no anchoring class toggled after a measure (it slid the card 225px on cold loads)")
assert.match(src, /useIsoLayoutEffect\(\(\) => \{\s*const root = rootRef\.current\s*const list = listRef\.current/, "the list is measured before paint")
assert.match(flat, /@font-face\{font-family:'pdf-newsreader-fb';src:local\('Georgia'\);size-adjust:/, "a metric-matched fallback keeps the title still when Newsreader swaps in")
assert.match(flat, /\.pdf-mascot\{position:relative;width:min\(100%,clamp\(196px,19cqw,240px\),var\(--mw,9999px\)\)/, "mascot is capped so its column ends on the closed list")
assert.match(flat, /\.pdf-left\{[^}]*align-self:start/, "mascot column does not stretch when a row opens")
assert.match(code, /const wide = root\.clientWidth >= 760 && root\.clientHeight > 520/, "JS layout switch matches the container queries")
assert.match(flat, /@container pdf \(max-width:759px\) and \(min-height:521px\)\{/, "phone layout")
assert.match(flat, /@container pdf \(max-height:520px\) and \(min-width:560px\)\{\.pdf-panel\{top:12px;/, "short frames pin the card to the top, clear of the preview button")
assert.match(flat, /prefers-reduced-motion: reduce\)\{\.pdf-root \*,[^}]*transition:none!important;animation:none!important/, "reduced motion stops transitions")
assert.match(code, /prefers-reduced-motion: reduce\)"\)\.matches\) return/, "reduced motion skips the fur parallax")
assert.match(flat, /\.pdf-q:focus-visible\{outline:2px solid/, "keyboard focus ring on questions")
assert.match(flat, /\.pdf-at a:focus-visible\{outline:2px solid/, "keyboard focus ring on the email link")
assert.match(code, /aria-expanded=\{isOpen\}/, "expanded state is announced")
assert.match(code, /aria-controls=\{"pdf-a-" \+ i\}/, "question controls its answer")
assert.match(code, /role="region"/, "answers are regions")
assert.match(code, /el\.inert = !isOpen/, "closed answers are inert (link not tabbable)")
assert.match(code, /IntersectionObserver/, "builds in when scrolled into view")
assert.match(code, /Math\.exp\(-dt \/ tau\)/, "pointer motion is time-damped, not a per-frame lerp")
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- logic, as shipped ----------
const start = src.indexOf("// #region faq")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { moodFor, nextIndex, listHeight, damp, splitEmail, cardTop } = R
// wide card: centred while closed, nudged up only when the tallest answer would crowd the bottom
assert.equal(cardTop(720, 508, 61), 106, "a 720 frame centres the closed card")
assert.equal(cardTop(600, 508, 61), 19, "a short frame lifts the card so an open answer still clears the bottom by 12px")
assert.equal(cardTop(560, 540, 80), 12, "never closer than 12px to the top")
assert.equal(moodFor({ wave: false, hover: false }), 0, "rest pose")
assert.equal(moodFor({ wave: false, hover: true }), 1, "looks at the list")
assert.equal(moodFor({ wave: true, hover: true }), 2, "a wave wins over looking")
assert.equal(nextIndex(0, "ArrowDown", 7), 1)
assert.equal(nextIndex(6, "ArrowDown", 7), 0, "wraps forward")
assert.equal(nextIndex(0, "ArrowUp", 7), 6, "wraps back")
assert.equal(nextIndex(3, "Home", 7), 0)
assert.equal(nextIndex(3, "End", 7), 6)
assert.equal(nextIndex(3, "Enter", 7), -1, "Enter is left to the button")
assert.equal(listHeight([50, 50, 50], 10, 60), 230, "rows + gaps + tallest answer")
assert.equal(listHeight([], 10, 60), 0)
assert.ok(Math.abs(damp(0, 1, 0.5, 0.5) - (1 - Math.exp(-1))) < 1e-12, "damping is exponential in time")
assert.ok(Math.abs(damp(0, 1, 0.5, 1 / 30) - damp(damp(0, 1, 0.5, 1 / 60), 1, 0.5, 1 / 60)) < 1e-12, "frame-rate independent")
assert.deepEqual(splitEmail("Write to a@b.c now", "a@b.c"), ["Write to ", "@@a@b.c", " now"])
assert.deepEqual(splitEmail("No address", "a@b.c"), ["No address"])
const items = [...code.matchAll(/q: "([^"]+)"/g)].map((m) => m[1])
assert.equal(items.length, 7, "seven questions, like the reference")
assert.ok(items.every((q) => q.endsWith("?") && q.length <= 36), "questions are short enough for one line on a phone")
console.log(slug + ": all checks passed")
