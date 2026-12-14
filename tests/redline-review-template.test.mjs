// Install-safety, reference and press-logic checks for components/redline-review-template.
// Run: node tests/redline-review-template.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "redline-review-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "@/components/ui/halftone-wordmark-footer"], "React plus the catalogue footer only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.ok(ts.includes('"@/components/ui/halftone-wordmark-footer"'), "the footer it imports resolves too")
for (const d of [demo, compact]) {
  assert.match(d, /from "@\/components\/ui\/redline-review-template"/, "demo imports the installed path")
  assert.match(d, /^"use client"/, "client demo")
}
assert.match(demo, /height="720px"/, "demo uses a px height")
assert.match(compact, /height="420px"/, "compact demo fits 21st's 674x420 preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function RedlineReviewTemplate\(/, "default export")
assert.doesNotMatch(src + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo + compact, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle\([^)]*\)\.color/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /height,\n\s+\["--color-background" as string\]: PAPER,\n\s+\["--color-foreground" as string\]: INK,\n\s+background: "var\(--color-background\)",\n\s+color: "var\(--color-foreground\)"/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.ok(Buffer.byteLength(demo) < 60_000, "demo stays small")
// images: only already-deployed catalogue assets, loaded CORS-clean for the canvas press
const urls = [...src.matchAll(/ASSET \+ "([^"]+)"/g)].map((m) => m[1])
assert.ok(urls.length >= 6, "the press has its pictures")
for (const u of urls) assert.match(u, /^[a-z0-9-]+\/[a-z0-9-]+\.webp$/, "catalogue webp: " + u)
assert.match(src, /const ASSET = "https:\/\/kedhar-components\.pages\.dev\/"/, "one asset host")
assert.match(src, /crossOrigin = "anonymous"/, "images load CORS-clean so the canvas can read them")
assert.match(src, /document\.getElementById\("rr-fonts"\)/, "the font link is injected once")

// no reference copy or identifiers; his own copy instead
const REFERENCE = [
  /cultural review/i, /new cultural geography/i, /reimagined/i, /enduring power/i, /culture in motion/i,
  /editorial website design/i, /issue no\. 68/i, /lisbon/i, /pinterest/i, /1145462486520997794/,
  /the art of slowness/i, /read feature/i, /editor'?s picks/i, /the latest/i,
]
for (const re of REFERENCE) {
  assert.doesNotMatch(src, re, "reference copy or identifier: " + re)
  assert.doesNotMatch(demo + compact + readme, re, "reference copy or identifier in demo/README: " + re)
}
assert.match(src, /name: "Client 1"[\s\S]*name: "Client 2"[\s\S]*name: "Client 3"/, "Client placeholders")
assert.match(src, /Project 01 · Client 1[\s\S]*Project 02 · Client 2/, "Project placeholders")
assert.match(src, /Kedhar Review/, "the masthead is his")
assert.match(src, /href: "mailto:" \+ email/, "his email only in a mailto link")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS = [")
const css = src.slice(cssAt, src.indexOf('].join("")', cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
let rules = 0
for (const m of css.matchAll(/"([^"{}]+)\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@")) continue
  rules++
  assert.ok(sel.split(",").every((x) => x.trim().startsWith(".rr")), "unscoped selector: " + sel)
}
assert.ok(rules >= 100, "the scope check saw real rules, saw " + rules)
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "reduced motion in CSS")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "reduced motion is read")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{\.rr \.rr-btn:hover/, "hover gated to fine pointers")
assert.match(css, /\.rr\[data-lock\]\{overflow-y:hidden\}/, "no scroll under the preloader")
assert.match(src, /e\.key === "Escape" \|\| e\.key === "Enter"\) handoff\(true\)/, "the preloader can be skipped from the keyboard")
assert.match(src, /className="rr-skip/, "and with a Skip button")
assert.match(src, /aria-invalid=\{err \? true : undefined\}/, "the email field reports errors")
assert.match(src, /aria-describedby="rr-err"/, "and links its message")
assert.match(src, /role="dialog" aria-modal="true"/, "mobile menu is a dialog")
assert.match(src, /if \(e\.key === "Escape"\) setMenu\(false\)/, "Escape closes the menu")
assert.match(src, /aria-pressed=\{final\}/, "the edits toggle reports its state")
assert.match(css, /\.rr \.rr-letter\{[^}]*overflow-x:clip/, "red-pen notes can't push the page sideways")
assert.match(src, /addEventListener\?\.\("loadingdone"/, "notes refit once the pen face loads")
assert.match(css, /\.rr \.rr-foot \.hwf-top\{padding-left:var\(--g\);padding-right:var\(--g\)\}/, "footer shares the page gutter")

// media
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")
assert.ok(existsSync(new URL("../media/" + slug + "/listing.md", import.meta.url)), "listing exists")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.ok(JSON.stringify(tpl).includes('"' + slug + '"'), "listed in scripts/templates.json")

// ---------- the press, as shipped ----------
const start = src.indexOf("// #region rr-logic")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "region markers")
const P = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))

// separation: paper prints nothing, ink prints solid, red goes to the red plate
for (const m of ["mono", "color", "key"]) {
  const w = P.separate(255, 255, 255, m)
  assert.ok(w.k < 0.01 && w.r === 0, m + ": white paper takes no ink")
}
assert.ok(P.separate(0, 0, 0, "mono").k > 0.95, "mono: black is solid")
assert.ok(P.separate(10, 10, 10, "key").k > 0.9, "key: dark hair stays solid")
const red = P.separate(200, 16, 46, "color")
assert.ok(red.r > 0.9 && red.k < 0.15, "color: brand red lands on the red plate, not the black")
const back = P.separate(200, 16, 46, "key")
assert.ok(back.a < 0.01 && back.k < 0.01, "key: the red backdrop is knocked out")
const skin = P.separate(196, 150, 128, "key")
assert.equal(skin.a, 1, "key: skin is kept")
for (let v = 0; v <= 255; v += 15) {
  const a = P.separate(v, v, v, "mono").k, b = P.separate(Math.min(255, v + 15), Math.min(255, v + 15), Math.min(255, v + 15), "mono").k
  assert.ok(b <= a + 1e-9, "mono tone curve is monotonic at " + v)
}
// screen geometry
assert.equal(P.dotRadius(0, 6, 1), 0)
assert.ok(Math.abs(P.dotRadius(1, 6, 1) - 4.2) < 1e-9, "full coverage closes the gaps (r = .7 pitch)")
assert.ok(P.dotRadius(0.25, 6, 1) < P.dotRadius(0.5, 6, 1), "more ink, bigger dot")
const cc = P.coverCrop(1000, 500, 400, 400, 0.5, 0)
assert.deepEqual(cc, { sx: 250, sy: 0, sw: 500, sh: 500 }, "cover crop keeps the aspect and the focus")
// print-in wave: the origin prints first, everything is printed by the end
assert.equal(P.waveGain(0, 0), 0)
assert.ok(P.waveGain(0, 0.4) > P.waveGain(0.5, 0.4), "the wave runs outwards")
for (let d = 0; d <= 1; d += 0.05) assert.equal(P.waveGain(d, 1), 1, "fully printed at t=1, d=" + d.toFixed(2))
// count, hand-off and nav
assert.equal(P.pad3(0), "000")
assert.equal(P.pad3(7.4), "007")
assert.equal(P.pad3(100), "100")
assert.equal(P.insetTo({ left: 600, top: 150, right: 1440, bottom: 900 }, 1440, 900), "inset(150.0px 0.0px 0.0px 600.0px)")
assert.equal(P.insetTo({ left: -20, top: -5, right: 1500, bottom: 950 }, 1440, 900), "inset(0.0px 0.0px 0.0px 0.0px)", "never a negative inset")
assert.ok(P.validEmail(" name@domain.com "))
for (const bad of ["", "name", "name@", "@x.com", "a@b", "a b@c.com"]) assert.equal(P.validEmail(bad), false, "rejects " + JSON.stringify(bad))
assert.equal(P.activeIndex([0, 600, 1200, 1800], 0), 0)
assert.equal(P.activeIndex([0, 600, 1200, 1800], 700), 1)
assert.equal(P.activeIndex([0, 600, 1200, 1800], 5000), 3)

console.log(slug + ": ok")
