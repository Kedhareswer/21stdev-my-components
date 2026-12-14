// Install-safety, reference and sequence checks for components/zipbag-resume.
// Run: node tests/zipbag-resume.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "zipbag-resume"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
for (const d of [demo, compact]) {
  assert.match(d, /from "@\/components\/ui\/zipbag-resume"/, "demo imports the installed path")
  assert.match(d, /^"use client"/, "client demo")
}
assert.match(demo, /height="720px"/, "demo uses a px height")
assert.match(compact, /height="420px"/, "compact demo fits 21st's 674x420 preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function ZipbagResume\(/, "default export")
assert.doesNotMatch(src + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /\["--color-background" as string\]: "#141414"/, "root sets its own palette tokens")
assert.match(src, /height,\n[^\n]*\n[^\n]*\n\s+background: "var\(--color-background\)",\n\s+color: "var\(--color-foreground\)"/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.ok(Buffer.byteLength(demo) < 60_000, "demo stays small")
assert.doesNotMatch(src, /https:\/\/kedhar-components/, "no hosted images: everything is drawn in code")
assert.match(src, /<img src=\{photo\}[^>]*width=\{120\} height=\{174\}/, "portrait has an explicit size")
assert.match(src, /\.zb-photo img\{[^}]*max-width:none/, "Preflight cannot shrink the portrait")
assert.match(src, /useId\(\)\.replace\(/, "SVG ids are per instance and url()-safe")
assert.match(src, /setPointerCapture\(e\.pointerId\)\n\s+\} catch/, "pointer capture is guarded")

// no reference copy or identifiers; his own copy instead
const REFERENCE = [
  /joseph/i, /jo\$eph/i, /tran dang/i, /josk/i, /ton duc/i, /thang/i, /fine arts/i, /ho chi minh/i, /district 7/i,
  /olyminus/i, /scubilion/i, /\bSLY\b/, /behance/i, /pinterest/i, /11800109/, /01\/04\/2000/, /vietnam/i,
  /\bVHS\b/, /HI-FI/i, /my logo/i, /what did i learn/i, /Skills®|Skills<sup>/, /Design skills/i, /Software skills/i,
  /Language:/i, />(Ps|Ai|Pr|Ae)</, /Serial Number/, /WORK EXPERIENCES/, /passionate/i,
]
for (const re of REFERENCE) {
  assert.doesNotMatch(src, re, "reference copy or identifier: " + re)
  assert.doesNotMatch(demo + readme, re, "reference copy or identifier in demo/README: " + re)
}
assert.match(src, /name: "Client 1"[\s\S]*name: "Client 2"[\s\S]*name: "Client 3"/, "Client placeholders")
assert.match(src, /name = "KEDHARESWER"/, "copy is about Kedhareswer")
assert.match(src, /href=\{"mailto:" \+ email\}/, "his email only in a mailto link")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS = [")
const css = src.slice(cssAt, src.indexOf('].join("")', cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
let rules = 0
for (const m of css.matchAll(/"([^"{}]+)\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@")) continue
  rules++
  assert.ok(sel.split(",").every((x) => x.trim().startsWith(".zb-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 60, "the scope check saw real rules, saw " + rules)
assert.match(css, /\.zb-root\{position:relative;box-sizing:border-box;width:100%/, "root is border-box and full width")
assert.match(css, /\.zb-root \*,\.zb-root \*::before,\.zb-root \*::after\{box-sizing:border-box\}/, "children border-box too")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "reduced motion in CSS")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "reduced motion is read")
assert.match(src, /if \(L\.reduce\) \{\n\s+drawZip\(PULL\.sealed\)/, "reduced motion starts sealed, no intro")
assert.match(src, /matchMedia\("\(hover: none\)"\)/, "touch screens get the bag opened for them")
assert.match(src, /e\.key === "Escape"/, "Escape puts an inspected piece back")
assert.match(src, /role: "button",\n\s+tabIndex:/, "pieces are keyboard reachable")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{\.zb-cta:hover/, "hover gated to fine pointers")
assert.match(css, /\.zb-cta:active\{transform:scale\(\.97\)\}/, "press feedback")
assert.doesNotMatch(src, /setAttribute\("(stdDeviation|baseFrequency|scale)"/, "no animated SVG filter attributes")
assert.match(src, /c\.toBlob\(/, "the crease field is painted once, then reused")

// media
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- the layout and the sequence, as shipped ----------
const start = src.indexOf("// #region layout")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))

// the zip: sealed shows no gap anywhere, open shows a full gap past the left end
for (let x = -300; x <= 300; x += 10) assert.equal(R.zipGap(x, R.PULL.sealed + 30), 0, "sealed zip has no gap at " + x)
for (let x = -200; x <= 300; x += 10) assert.ok(R.zipGap(x, R.PULL.open) > 6.9, "open zip is open at " + x)

// every piece rests inside the bag (its centre and most of its box)
for (const id of R.ORDER) {
  const p = R.HOME[id], z = R.SIZE[id]
  assert.ok(Math.abs(p.x) + z.w / 2 <= R.BAG.w / 2 + 2, id + " fits the bag's width")
  assert.ok(Math.abs(p.y) + z.h / 2 <= R.BAG.h / 2 - 4, id + " fits the bag's height")
}
// spread poses sit inside the wide box, clear of the bag's centre column
for (const id of R.ORDER) {
  const p = R.SPREAD[id], z = R.SIZE[id]
  const reach = Math.hypot(z.w, z.h) / 2
  assert.ok(Math.abs(p.x) + reach <= R.BOX.wide.w / 2 + 10, id + " spread stays in the wide box")
  assert.ok(Math.abs(p.y) + z.h / 2 <= R.BOX.wide.h / 2, id + " spread stays in the wide box (y)")
  assert.ok(Math.abs(p.x) >= R.BAG.w / 2 - 20, id + " spreads out of the bag")
}
assert.equal(R.layoutFor(1440, 900), "wide")
assert.equal(R.layoutFor(674, 420), "wide")
assert.equal(R.layoutFor(390, 844), "tall")
assert.equal(R.layoutFor(1024, 1366), "tall")
assert.ok(R.fitScale(1440, 900, true) < R.fitScale(1440, 900, false), "opening pulls the camera back")
assert.ok(R.fitScale(3840, 2160, false) <= 1.15, "scale is capped")

// opening: the plastic slackens before the pieces lift above it; they settle after travelling
const o = R.openSchedule()
assert.ok(o.zipEnd <= o.lift - R.TIMING.dip, "zip finishes before the film dips")
assert.ok(o.filmBack > o.lift, "film comes back only after the pieces are above it")
assert.equal(o.settle, o.lift + R.TIMING.travel + R.TIMING.stagger * (R.ORDER.length - 1), "open settles when the last piece lands")
// closing: pieces travel home, then go under the film, then the zip runs
const c = R.closeSchedule()
assert.ok(c.home >= R.TIMING.dip, "film dips before the pieces move")
assert.equal(c.under, c.home + R.TIMING.travel + R.TIMING.stagger * (R.ORDER.length - 1), "pieces go under only after the last one lands")
assert.ok(c.zip >= c.under + R.TIMING.dip, "zip waits for the film")
assert.ok(R.TIMING.travel >= 700 && R.TIMING.zip >= 500, "never snappy")

// a dragged piece can't leave the stage
const q = R.clampPose({ x: 9999, y: -9999, r: 3 }, 500, 300)
assert.deepEqual(q, { x: 454, y: -254, r: 3 })
// inspect never enlarges past 1:1 on screen, and fits
for (const [w, h, s] of [[390, 844, 0.57], [1440, 900, 0.9], [1920, 1080, 1.15], [674, 420, 0.43]]) {
  for (const id of R.ORDER) {
    const k = R.inspectScale(id, w, h, s)
    assert.ok(k * s <= Math.max(1, s) + 1e-9, id + " inspect stays at or under layout size at " + w)
    assert.ok(R.SIZE[id].w * k * s <= w * 0.9 + 0.5 && R.SIZE[id].h * k * s <= h * 0.8 + 0.5, id + " inspect fits " + w + "x" + h)
  }
}

// the QR encoder is the real one, lifted from flatlay-resume-board
const qs = src.indexOf("// #region qr")
const qe = src.indexOf("// #endregion", qs)
const Q = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(qs, qe))))
const m = Q.qrMatrix("https://kedhar.pages.dev")
assert.ok(m && m.length === 25, "version 2 matrix for the portfolio URL")
assert.equal(m[0].slice(0, 7).join(""), "1111111", "finder pattern")

console.log("zipbag-resume: ok")
