// Install-safety and layout check for components/scribble-storm-404.
// Run: node tests/scribble-storm-404.test.mjs
//
// The source assertions guard the silent install failures. The layout math is
// lifted out of the component's `#region logic` (types stripped by Node) and
// run at the sizes the piece is audited at, so a regression in the composition
// fails here before anyone looks at a screenshot.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const src = readFileSync(new URL("../components/scribble-storm-404/scribble-storm-404.tsx", import.meta.url), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

// A root that inherits its height collapses to 0px once installed.
assert.ok(/height = "100svh"/.test(src), "root height must default to a definite length")
assert.ok(/style=\{\{ \.\.\.vars, height,/.test(src), "the height prop must reach the root")
assert.doesNotMatch(src, /className=\{?["'`][^"'`]*\bh-full\b/, "no h-full anywhere")

// Preflight's `img, svg { max-width: 100% }` must not squeeze the drawing.
assert.ok((src.match(/maxWidth: "none"/g) || []).length >= 6, "every svg and image needs maxWidth: none")
for (const m of src.matchAll(/<img[\s\S]*?\/>/g)) {
  assert.ok(/maxWidth: "none"/.test(m[0]), "an <img> without maxWidth: none: " + m[0].slice(0, 80))
  assert.ok(/width: /.test(m[0]) && /height: /.test(m[0]), "an <img> without explicit width and height")
}
assert.ok(/<svg[\s\S]{0,200}width=\{L\.W\}\s+height=\{L\.H\}/.test(src), "the scene svg needs explicit width and height")

// 21st ships this file alone.
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /^\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.doesNotMatch(src, /^\s*["'].*(?:^|[}"'])\s*(\*|body|html|:root)\s*\{/m, "no global selectors in the CSS string")
const css = src.slice(src.indexOf("const FONT_CSS"), src.indexOf("export type ScribbleStorm404Props"))
assert.doesNotMatch(css, /`|\$\{/, "no backticks or ${ in the CSS string")
// Pictures come only from the site, at absolute URLs (the workshop serves them from dev/public).
for (const m of src.matchAll(/https?:\/\/[^\s"')]+/g)) {
  if (m[0].startsWith("http://www.w3.org")) continue
  assert.ok(m[0].startsWith("https://kedhar-components.pages.dev/scribble-storm-404/"), "unexpected URL " + m[0])
}
const pub = new URL("../dev/public/scribble-storm-404/", import.meta.url)
for (const file of ["plate-wide.webp", "plate-tall.webp", "pencil-0.webp", ...[0, 1, 2, 3, 4, 5].map((i) => "fg-" + i + ".webp")])
  assert.ok(existsSync(new URL(file, pub)), "missing dev/public/scribble-storm-404/" + file)

// Only declared packages.
const imports = [...src.matchAll(/^import[^"']*["']([^"']+)["']/gm)].map((m) => m[1])
for (const name of imports) {
  assert.ok(!name.startsWith(".") && !name.startsWith("@/"), "no local imports: " + name)
  const pkgName = name.startsWith("@") ? name.split("/").slice(0, 2).join("/") : name.split("/")[0]
  assert.ok(pkgName in (pkg.dependencies || {}) || pkgName in (pkg.devDependencies || {}) || pkgName in (pkg.peerDependencies || {}), "undeclared import " + name)
}
assert.deepEqual([...new Set(imports)], ["react"], "React is the only import")

// Motion is optional, off-screen is paused, and the clock is inspectable.
assert.ok(src.includes('matchMedia("(prefers-reduced-motion: reduce)")'), "must honour prefers-reduced-motion")
assert.ok(src.includes("reduced.current ? STORY.end"), "reduced motion must render the finished scene")
assert.ok(src.includes("IntersectionObserver") && src.includes("a.pause()"), "must pause off-screen")
assert.ok(src.includes('id: "scribble-storm-404-clock"'), "the story clock must stay seekable by id")

// The palette is fixed on the root, not inherited from the host theme.
assert.ok(/"--s4-ink": INK/.test(src) && /color: "var\(--s4-ink\)"/.test(src), "palette vars must be set inline on the root")
assert.doesNotMatch(src, /text-foreground|text-muted-foreground|bg-background/, "no host theme colours")

// Copy and destination are props; the way home is a real link.
for (const p of ["homeHref = \"/\"", "title = ", "message = ", "linkLabel = ", "onHome"]) assert.ok(src.includes(p), "missing prop " + p)
assert.ok(/<a[\s\S]{0,80}href=\{homeHref\}/.test(src), "home must be a real <a href>")

// ---- layout math, run for real ----
const start = src.indexOf("// #region logic")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "logic region markers missing")
const js = stripTypeScriptTypes(src.slice(start, end))
const L = await import("data:text/javascript," + encodeURIComponent(js))

const inside = (b, W, H) => b.x >= 0 && b.y >= 0 && b.x + b.w <= W && b.y + b.h <= H
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
for (const [W, H] of [[1440, 720], [1280, 720], [1920, 720], [1024, 720], [390, 720], [1536, 720], [768, 1024]]) {
  const l = L.layout(W, H)
  const tag = W + "x" + H
  const note = { x: l.note.x, y: l.note.y, w: l.note.w, h: l.note.h }
  assert.ok(inside(note, W, H), tag + ": note must sit inside the frame")
  const ink = { x: l.digits[0].x, y: Math.min(...l.digits.map((d) => d.y)), w: l.digits[2].x + l.digits[2].w - l.digits[0].x, h: l.DH * 1.04 }
  assert.ok(ink.x >= 0 && ink.x + ink.w <= W && ink.y >= 0 && ink.y + ink.h <= H, tag + ": the 404 must fit the frame")
  if (!l.portrait) assert.ok(ink.w >= W * 0.6, tag + ": the 404 must span at least 60% of the width (" + Math.round((100 * ink.w) / W) + "%)")
  // the note never covers the 0 or Blot
  const zero = l.digits[1]
  assert.ok(!hit(note, { x: zero.x, y: zero.y, w: zero.w, h: zero.h * 0.98 }), tag + ": note overlaps the 0")
  for (const p of l.props) assert.ok(!hit(note, p), tag + ": note overlaps the painted abacus or the pencil")
  // the plate always covers the frame
  assert.ok(l.plate.x <= 0 && l.plate.y <= 0 && l.plate.x + l.plate.w >= W && l.plate.y + l.plate.h >= H, tag + ": plate must cover the frame")
  // the sums sit inside the frame
  for (const sm of l.sums) {
    const wd = L.sumWidth(sm)
    assert.ok(sm.x - wd / 2 > 0 && sm.x + wd / 2 < W, tag + ": sum off-frame: " + sm.text)
  }
  assert.ok(Math.abs(zero.x + zero.w / 2 - W / 2) < 1, tag + ": the 0 is centred")
}

// Played through the warp, the expression track stays continuous: nothing
// moves more than 25 units (degrees, mostly) in one 60 fps frame.
let prev = L.poseAt(0)
for (let t = 1 / 60; t < L.REAL_END + 2; t += 1 / 60) {
  const p = L.poseAt(L.storyTime(t))
  for (const k of Object.keys(p)) assert.ok(Math.abs(p[k] - prev[k]) < 25, "pose jump in " + k + " at t=" + t.toFixed(2))
  prev = p
}

// Text width table agrees with the font's metrics for the note copy.
// The warp is monotonic and lands the beats where the README says.
for (let t = 0.01; t < 8; t += 0.01) assert.ok(L.storyTime(t) > L.storyTime(t - 0.01), "warp must move forward")
const real = (st) => { let t = 0; while (L.storyTime(t) < st) t += 0.005; return t }
assert.ok(real(L.STROKES[L.STROKES.length - 1][3]) < 4.1, "the 404 must be written by about 4 s")
assert.ok(real(L.STORY.note + 1.5) < 5.35, "the link must be readable by about 5.3 s")

// Brush outlines are closed, finite paths.
const bo = L.brushOutline(L.mapPath(L.FOUR[0], { x: 0, y: 0, w: 200, h: 300 }), 20, 1)
assert.ok(bo.startsWith("M ") && bo.endsWith(" Z") && !/NaN|Infinity/.test(bo), "brush outline malformed")
assert.ok((bo.match(/ L /g) || []).length > 200, "brush outline too coarse")

assert.ok(L.textWidth("Page not found", 100) > 500 && L.textWidth("Page not found", 100) < 700)

console.log("scribble-storm-404: ok")
