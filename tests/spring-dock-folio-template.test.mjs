// Runnable check for components/spring-dock-folio-template: install safety and the dock's pure logic.
// Run: node tests/spring-dock-folio-template.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "spring-dock-folio-template"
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
assert.match(src, /maxWidth: "none"/, "media is guarded against Preflight")
assert.doesNotMatch(src, /https?:\/\/(?!fonts\.googleapis\.com|21st\.dev\/@kedhareswer)/, "no asset or link hosts beyond the fonts and his own profile")
assert.doesNotMatch(src + readme, /Matthew|Chudnovski|BBDO|DDB|Yandex|Alrosa|staya|IADAS|Webby|Telegram|LinkedIn|Cannes|Framer/i, "no reference identifiers")
for (const t of ["Client 1", "Client 2", "Client 3", "Project 01", "Project 02", "Kedhareswer"]) assert.ok(src.includes(t), "copy: " + t)

// the scoped stylesheet
const css = src.slice(src.indexOf("const CSS = ["), src.indexOf('].join("\\n")'))
assert.ok(css.length > 6000, "found the CSS block")
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, template holes or @import in the CSS")
assert.doesNotMatch(css, /ease-in[^-]/, "never ease-in")
assert.doesNotMatch(css, /scale\(0\)/, "nothing scales from zero")
assert.doesNotMatch(css, /(^|["},])\s*(\*|body|html|:root)\s*\{/, "no bare global resets")
assert.doesNotMatch(css, /backdrop-filter|filter:blur/, "no blur filters: they stalled the hand-off")
assert.doesNotMatch(css, /transform:none/, "an active state never erases a base transform")
for (const sel of css.matchAll(/"([^"{]+)\{/g)) {
  const s = sel[1].trim()
  if (s.startsWith("@")) continue
  assert.ok(/^\.sd-|^0%|^100%|^60%|^50%/.test(s), "rule is scoped to the piece: " + s)
}
assert.match(css, /\.sd-root :where\(button\)/, "the button reset cannot outrank the piece's own button rules")

// structure
assert.match(src, /container-type:size/, "the stage is a size container")
assert.match(src, /role="toolbar"/, "the dock is a toolbar")
assert.match(src, /role="dialog"/, "a window is a dialog")
assert.match(src, /ev\.key === "Escape"/, "Escape closes the window")
assert.match(src, /\.inert = /, "the hidden view is inert")
assert.doesNotMatch(src, /const W = \(/, "words are not a component declared in render (it remounted them every render)")
assert.equal((src.match(/id: "/g) || []).length, 10, "ten tiles")
assert.equal((src.match(/kind: "work",/g) || []).length, 7, "seven work tiles before the divider")
assert.match(src, /const SPLIT = 7/, "the divider sits before the contact tiles")

// the dock's logic
const L = await liftRegion(src, "sd-logic")
assert.equal(L.clamp(5, 0, 3), 3)
assert.equal(L.lerp(0, 10, 0.25), 2.5)
assert.equal(L.smooth(0, 1, 0), 0)
assert.equal(L.smooth(0, 1, 1), 1)
assert.equal(L.smooth(0, 1, 0.5), 0.5)
assert.equal(L.pad(7, 3), "007")
assert.equal(L.pad(100, 3), "100")
assert.equal(L.pad(3, 2), "03")

// magnification: full under the pointer, gone far away, symmetric
assert.equal(L.magnify(0, 60, 1.8), 1.8)
assert.ok(L.magnify(600, 60, 1.8) < 1.0001)
assert.equal(L.magnify(40, 60, 1.8), L.magnify(-40, 60, 1.8))
assert.ok(L.magnify(30, 60, 1.8) > L.magnify(60, 60, 1.8), "falls off with distance")

// a spring settles on its target and never explodes at the frame cap
let x = 0
let v = 0
let peak = 0
for (let i = 0; i < 400; i++) {
  ;[x, v] = L.springStep(x, v, 1, 420, 30, 0.017)
  peak = Math.max(peak, x)
}
assert.ok(Math.abs(x - 1) < 0.001 && Math.abs(v) < 0.01, "the tile spring settles")
assert.ok(peak > 1 && peak < 1.2, "with a small overshoot, " + peak)
x = 0
v = 0
for (let i = 0; i < 400; i++) [x, v] = L.springStep(x, v, 1, 420, 30, 0.034)
assert.ok(Number.isFinite(x) && Math.abs(x - 1) < 0.01, "stable at the 34 ms frame cap")

// tile size: fits every stage, with room for the magnified row
for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [674, 420], [320, 568]]) {
  const b = L.tileSize(w, h, 10, false)
  assert.ok(b >= 20 && b <= 56, w + "x" + h + " tile " + b)
  assert.ok(10 * b * 1.14 + b * 0.5 + 16 <= w - 20, w + "x" + h + " the resting dock fits")
  assert.ok(L.tileSize(w, h, 10, true) <= b, "the compact dock is never larger")
}
assert.equal(L.tileSize(1440, 900, 10, false), 56)

// rest positions: symmetric about the centre, one divider's width between the groups
const pitch = 60
const gap = 25
const xs = Array.from({ length: 10 }, (_, i) => L.restX(i, 10, pitch, 7, gap))
assert.ok(Math.abs(xs[0] + xs[9]) < 1e-9, "the row is centred")
for (let i = 1; i < 10; i++) assert.ok(Math.abs(xs[i] - xs[i - 1] - (i === 7 ? pitch + gap : pitch)) < 1e-9, "pitch at " + i)
for (let i = 0; i < 10; i++) assert.equal(L.tileAt(xs[i], 10, pitch, 7, gap), i, "tileAt finds tile " + i)
assert.equal(L.tileAt(xs[0] - pitch, 10, pitch, 7, gap), -1, "nothing left of the row")
assert.equal(L.tileAt(xs[6] + (pitch + gap) / 2, 10, pitch, 7, gap), -1, "nothing on the divider")

// anchoring: no shift at rest, and the point under the pointer stays put while the row swells
const rest = Array.from({ length: 10 }, () => pitch)
for (const u of [-400, -300, -100, 0, 137, 290, 400]) assert.ok(Math.abs(L.anchorShift(u, rest, pitch, 7, gap)) < 1e-9, "no shift at rest for " + u)
const place = (u, widths) => {
  // where the rest point u lands in a centred row of these widths
  const total = 10 * pitch + gap
  const live = widths.reduce((a, c) => a + c, gap)
  let a = u + total / 2
  let out = -live / 2
  for (let i = 0; i < 10; i++) {
    if (i === 7) {
      if (a <= gap) return out + a
      a -= gap
      out += gap
    }
    if (a <= pitch) return out + (a / pitch) * widths[i]
    a -= pitch
    out += widths[i]
  }
  return out
}
for (const u of [xs[0], xs[2] + 11, xs[6], xs[7] - 3, xs[9]]) {
  const widths = xs.map((c) => pitch * L.magnify(u - c, pitch * 1.3, 1.8))
  const shift = L.anchorShift(u, widths, pitch, 7, gap)
  assert.ok(Math.abs(place(u, widths) + shift - u) < 1e-6, "the point under the pointer holds still at " + u.toFixed(0))
}

// windows: inside the stage, clear of the dock, panes add up
for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [674, 420]]) {
  const b = L.tileSize(w, h, 10, false)
  const zone = Math.min(84, Math.max(14, h * 0.07)) + b * 1.5 + 28
  const g = L.windowBox(w, h, zone)
  assert.ok(g.x >= 12 && g.x + g.w <= w - 12, w + "x" + h + " window inside the stage")
  assert.ok(g.y >= 12 && g.y + g.h <= h - zone + 0.5, w + "x" + h + " window clear of the dock")
  assert.ok(Math.abs(g.x + g.w / 2 - w / 2) <= 0.5, "centred")
  assert.equal(g.narrow, w < 560)
  if (g.narrow) assert.equal(g.ch + g.bh, g.h, "cover over text on a phone")
  else assert.equal(g.cw + g.bw, g.w, "cover beside text")
  assert.ok(g.bh >= 200, w + "x" + h + " text pane is tall enough, " + g.bh)
}

console.log("spring-dock-folio-template: ok")
