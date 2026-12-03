// Install-safety and layout check for components/prism-monolith-404.
// Run: node tests/prism-monolith-404.test.mjs
//
// The source assertions guard the silent install failures. The layout math is
// lifted out of the component's `#region logic` (types stripped by Node) and
// run at the sizes the piece is audited at.
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "prism-monolith-404"
const src = readFileSync(new URL("../components/" + slug + "/" + slug + ".tsx", import.meta.url), "utf8")
const demo = readFileSync(new URL("../components/" + slug + "/demo.tsx", import.meta.url), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// A root that inherits its height collapses to 0px once installed.
assert.ok(/height = "100svh"/.test(src), "root height must default to a definite length")
assert.ok(/style=\{\{ \.\.\.vars, height \}\}/.test(src), "the height prop must reach the root")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full anywhere")
// The demo is bounded: about 720 px on a page, never taller than 21st's preview frame.
assert.ok(demo.includes('height="min(100svh, 720px)"'), "demo height must be min(100svh, 720px)")
assert.ok(tsconfig.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")

// Preflight's `img, svg, canvas { max-width: 100% }` must not squeeze the scene.
const tags = [...src.matchAll(/<(img|canvas)\b[\s\S]*?\/>/g), ...src.matchAll(/<(svg)\b[\s\S]*?\n\s+>/g)]
assert.equal(tags.length, 5, "expected 1 img, 1 canvas and 3 svg tags, got " + tags.length)
for (const m of tags) {
  assert.ok(/maxWidth: "none"/.test(m[0]), "a <" + m[1] + "> without maxWidth: none")
  assert.ok(/width=\{|width: /.test(m[0]) && /height=\{|height: /.test(m[0]), "a <" + m[1] + "> without explicit width and height")
}

// 21st ships this file alone.
assert.doesNotMatch(src, /@import/, "no @import")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("export type PrismMonolith404Props"))
assert.doesNotMatch(css, /`|\$\{/, "no backticks or ${ in the CSS string")
assert.doesNotMatch(css, /(^|[}"])\s*(\*|body|html|:root)\s*[{,]/, "no global selectors in the CSS string")
for (const sel of css.match(/[^{}"+]+\{/g) || []) {
  const s = sel.replace(/\{$/, "").trim()
  if (s.startsWith("@") || /^(from|to|\d+(\.\d+)?%)$/.test(s)) continue
  assert.ok(s.split(",").every((x) => x.trim().startsWith(".pm4-")), "unscoped selector: " + s)
}
// Pictures come only from the site, at absolute URLs (the workshop serves them from dev/public).
for (const m of src.matchAll(/https?:\/\/[^\s"')]+/g)) {
  if (m[0].startsWith("http://www.w3.org")) continue
  assert.ok(m[0].startsWith("https://kedhar-components.pages.dev/" + slug + "/"), "unexpected URL " + m[0])
}
const pub = new URL("../dev/public/" + slug + "/", import.meta.url)
for (const v of ["wide", "tall"]) for (const n of ["sky", "clouds", "fg"]) assert.ok(existsSync(new URL(n + "-" + v + ".webp", pub)), "missing dev/public/" + slug + "/" + n + "-" + v + ".webp")

// Only declared packages; React is the only import.
const imports = [...src.matchAll(/^import[^"']*["']([^"']+)["']/gm)].map((m) => m[1])
for (const name of imports) {
  assert.ok(!name.startsWith(".") && !name.startsWith("@/"), "no local imports: " + name)
  assert.ok(name in (pkg.dependencies || {}) || name in (pkg.devDependencies || {}), "undeclared import " + name)
}
assert.deepEqual([...new Set(imports)], ["react"], "React is the only import")

// Motion is optional, off-screen is paused, and the clock is inspectable.
assert.ok(src.includes('matchMedia("(prefers-reduced-motion: reduce)")'), "must honour prefers-reduced-motion")
assert.ok(src.includes("reduced.current ? 1e4"), "reduced motion must render the finished screen")
assert.ok(src.includes('.pm4-root[data-still] .pm4-star'), "reduced motion must stop the stars")
assert.ok(src.includes("IntersectionObserver") && src.includes("a.pause()") && src.includes("visibilitychange"), "must pause off-screen and in hidden tabs")
assert.ok(src.includes('id: "prism-monolith-404-clock"'), "the clock must stay seekable by id")
// backdrop-filter needs no opacity/filter/mask on the glass's ancestors: the layers only move.
assert.ok(/\.pm4-layer\{position:absolute;left:0;top:0;will-change:transform\}/.test(css), "parallax layers carry transform only")
assert.ok(css.includes("-webkit-backdrop-filter:blur(7px)"), "Safari needs the prefixed backdrop-filter")

// The palette is fixed on the root, not inherited from the host theme.
assert.ok(/"--pm4-ink": INK/.test(src) && /color: "var\(--pm4-ink\)"/.test(src), "palette vars must be set inline on the root")
assert.doesNotMatch(src, /text-foreground|text-muted-foreground|bg-background|bg-foreground/, "no host theme colours")

// One way home, a real link; copy and destination are props.
for (const p of ['homeHref = "/"', "message = ", 'linkLabel = "Back home"']) assert.ok(src.includes(p), "missing prop " + p)
assert.equal((src.match(/<a\b/g) || []).length, 1, "exactly one link")
assert.ok(/<a[\s\S]{0,80}href=\{homeHref\}/.test(src), "home must be a real <a href>")
assert.ok(src.includes("<h1") && src.includes("aria-labelledby"), "a real heading names the region")

// Original copy only: none of the reference's text.
assert.doesNotMatch(src, /ralulis/i, "no text lifted from the reference")

// ---- layout math, run for real ----
const start = src.indexOf("// #region logic")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "logic region markers missing")
const L = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))

for (const c of L.WORD + L.SUB + L.BIG) assert.ok(L.hasGlyph(c), "no pixel glyph for " + JSON.stringify(c))
const msg = "This page drifted off the edge of the map. The trail home is still lit."
const inside = (b, o, m = 0) => b.x >= o.x + m && b.y >= o.y + m && b.x + b.w <= o.x + o.w - m && b.y + b.h <= o.y + o.h - m
const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
for (const [W, H] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [674, 420], [1440, 720], [768, 1024], [2560, 1440]]) {
  const l = L.layout(W, H, msg.length)
  const tag = W + "x" + H
  // the plate covers the frame even at full parallax travel
  const p = l.plate
  for (const d of Object.values(L.DEPTH)) {
    assert.ok(p.x + d * l.travel.x <= 0 && p.x + p.w - d * l.travel.x >= W, tag + ": plate edge shows at full x travel")
    assert.ok(p.y + d * l.travel.y <= 0 && p.y + p.h - d * l.travel.y >= H, tag + ": plate edge shows at full y travel")
  }
  // the glass sits in the frame, centred
  assert.ok(l.face.x > 0 && l.face.x + l.face.w < W && l.face.y > 0, tag + ": glass leaves the frame")
  assert.ok(Math.abs(l.face.x + l.face.w / 2 - W / 2) < 1, tag + ": glass is centred")
  // every line of type sits on the glass, in order, not overlapping
  const link = { ...l.linkBox, w: 9 * l.fs * 0.62 + 2.2 * l.fs }
  const T = [l.wordBox, l.bigBox, l.subBox, l.copyBox, link]
  for (const b of T) assert.ok(inside(b, l.face, 6), tag + ": type leaves the glass")
  for (let i = 1; i < T.length; i++) assert.ok(T[i].y >= T[i - 1].y + T[i - 1].h, tag + ": type out of order or overlapping")
  // the caustic ring never crosses the type
  const ring = { x: l.ring.x - l.ring.rx * 1.25, y: l.ring.y - l.ring.ry * 1.6, w: l.ring.rx * 2.5, h: l.ring.ry * 3.2 }
  for (const b of T) assert.ok(!hit(ring, b), tag + ": caustic ring crosses the type")
  // readable sizes
  assert.ok(l.fs >= 11 && l.small >= 2 && l.big >= 4, tag + ": type too small (fs " + l.fs + ", small " + l.small + ", big " + l.big + ")")
  assert.ok(Number.isInteger(l.big) && Number.isInteger(l.mid) && Number.isInteger(l.small), tag + ": pixel cells must be whole pixels")
}

// Glitch schedule is seeded, sparse and short.
assert.ok(L.GLITCHES[0][0] > L.BEATS.end, "no idle glitch during the intro")
for (let i = 1; i < 40; i++) {
  const gap = L.GLITCHES[i][0] - L.GLITCHES[i - 1][0]
  assert.ok(gap >= 3.6 && gap <= 7, "glitches every 3.6–7 s")
  assert.ok(L.GLITCHES[i][1] < 0.3, "glitches stay short")
}
assert.equal(L.glitchAt(L.BEATS.end + 0.5), 0)
assert.equal(L.glitchAt(L.GLITCHES[2][0] + 0.01), 1)
// Beats are staggered and in order.
const b = L.BEATS
assert.ok(b.power < b.word && b.word < b.scan && b.scan < b.sub && b.sub < b.copy && b.copy < b.link && b.link < b.end)
assert.ok(b.word + L.WORD.length * L.WORD_RATE <= b.scan + 0.05, "the label is typed before the 404 scans in")
assert.ok(b.sub + L.SUB.length * L.SUB_RATE <= b.copy + 0.1, "'Not Found' is typed before the copy rises")

console.log(slug + ": ok")
