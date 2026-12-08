// Runnable check for components/switchboard-folio-template: install safety, the board's layout maths, the motion
// helpers and the copy.
// Run: node tests/switchboard-folio-template.test.mjs
//
// What breaks silently here: a CSS selector that leaks out of .sb-root, palette vars set inline (then the ?dark
// override can't win and the page stays light under dark accents), a word that lands on the copy, a switch pitch that
// isn't a whole device pixel (the grid shimmers), damping that stops short of its target, a spinner centred on a grid
// track wider than its button, an eyebrow sneaking back above a heading, or copy that names the reference.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "switchboard-folio-template"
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

assert.match(demo, /from "@\/components\/ui\/switchboard-folio-template"/, "demo imports the installed path")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /className="sb-hero" style=\{\{ minHeight: height \}\}/, "the hero takes the height prop")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]).filter((u) => !u.startsWith("http://www.w3.org/"))
assert.deepEqual(urls, ["https://fonts.googleapis.com/css2?family=Funnel+Display:wght@500;600&family=Funnel+Sans:wght@400;500&family=Martian+Mono:wght@400;500&display=swap"], "only the font stylesheet is fetched")
assert.doesNotMatch(demo, /https?:\/\//, "the demo is self-contained")
assert.match(src, /cancelAnimationFrame\(raf\)/, "loops are cancelled on unmount")
assert.match(src, /ro\.disconnect\(\)/, "the board's ResizeObserver is released")
assert.match(src, /io\.disconnect\(\)/, "observers are released")
assert.match(src, /removeEventListener\("pointermove"/, "pointer listeners are removed")
assert.match(src, /<canvas ref=\{canvasRef\} className="sb-board" aria-hidden="true" \/>/, "the board is decoration for assistive tech")
assert.match(src, /<span className="sb-vh">\{name\}, <\/span>/, "the name the board spells is in the h1 as text")

const css = src.slice(src.indexOf("const CSS ="))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /:where\(\.dark\) \.sb-root\{--sb-paper:/, "a dark palette for the ?dark check")
assert.match(css, /\.sb-root\{--sb-cobalt:#2236d9;/, "the palette lives in the scoped CSS")
assert.doesNotMatch(src.slice(0, src.indexOf("const CSS =")), /"--sb-(paper|ink|soft|line|cobalt|white)"/, "palette vars are never inline (an inline var beats the dark override)")
assert.match(css, /\.sb-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.match(css, /\.sb-root\{[^}]*box-sizing:border-box;width:100%/, "the root sizes itself even without Preflight")
assert.match(css, /\.sb-board\{[^}]*max-width:none/, "Preflight can't shrink the board")
assert.match(css, /\.sb-copy\{grid-row:3;/, "the copy sits on the hero's last row, never in the board's band")
assert.match(css, /@media \(max-height:520px\) and \(min-width:560px\)\{\.sb-head\{justify-content:flex-end/, "in 21st's short preview frame the logo leaves the top-left corner")
assert.match(css, /\.sb-hero\{[^}]*padding:[^;]* 56px;/, "the bottom copy clears the preview's bottom-right button")
assert.match(css, /\.sb-pay-l\{position:absolute;inset:0;/, "pay labels are centred on the button itself, not on a grid track wider than the collapsed circle")
assert.match(css, /\.sb-pay-spin\{position:absolute;left:50%;top:50%;margin:-13px 0 0 -13px/, "the spinner is centred on the button")
let rules = 0
const body = css.replace(/^const CSS =\s*/, "").replace(/\/\*[^*]*\*\//g, "")
for (const m of body.matchAll(/(?<=^|[{}"])\s*([^{}"+]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^(\.sb-|:where\(\.dark\) \.sb-)/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 80, "the scope check saw real rules, saw " + rules)
assert.doesNotMatch(src, /data-reveal/, "reveal hooks use our own attribute (data-reveal is used by other libraries)")

// ---- type scale and eyebrows -----------------------------------------------
const sizes = new Set([...css.matchAll(/font-size:([^;}]+)/g)].map((m) => m[1]))
assert.deepEqual([...sizes].sort(), ["var(--sb-f1)", "var(--sb-f2)", "var(--sb-f3)", "var(--sb-f4)"].sort(), "four type sizes on the whole page")
assert.doesNotMatch(src, /<p className="sb-meta[^"]*">[^<]*<\/p>\s*<h2/, "no eyebrow label above a heading")

// ---- board maths ------------------------------------------------------------
const { clamp01, damp, easeInOut, GLYPHS, GW, GH, wordBitmap, layoutBoard, waveDelay, payNext, stepProgress, FLIP } = await liftRegion(src, "motion")
for (const [ch, rows] of Object.entries(GLYPHS)) {
  assert.equal(rows.length, GH, ch + " is " + GH + " rows")
  assert.ok(rows.every((r) => r.length === GW && /^[#.]+$/.test(r)), ch + " rows are " + GW + " cells")
}
const one = wordBitmap("KEDHAR", 1)
assert.deepEqual([one.w, one.h], [6 * GW + 5, GH], "one line: six letters and five gaps")
const two = wordBitmap("KEDHAR", 2)
assert.deepEqual([two.w, two.h], [3 * GW + 2, GH * 2 + 2], "two lines: three letters each, two rows apart")
assert.equal(one.on.length, two.on.length, "the split keeps every lit cell")
assert.equal(wordBitmap("KEDXHAR", 1).w, one.w, "letters the board doesn't know are skipped")

const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const cases = [
  // W, H, dpr, quiet boxes (header, h1, side) roughly as the page lays them out
  [1440, 900, 1, [{ x: 49, y: 30, w: 150, h: 34 }, { x: 1163, y: 30, w: 228, h: 30 }, { x: 49, y: 740, w: 590, h: 104 }, { x: 1101, y: 680, w: 290, h: 164 }]],
  [674, 420, 1, [{ x: 290, y: 18, w: 360, h: 30 }, { x: 23, y: 300, w: 330, h: 64 }, { x: 360, y: 196, w: 290, h: 168 }]],
  [390, 844, 3, [{ x: 16, y: 16, w: 150, h: 30 }, { x: 180, y: 16, w: 194, h: 30 }, { x: 16, y: 540, w: 358, h: 64 }, { x: 16, y: 620, w: 358, h: 170 }]],
  [1920, 1080, 1.25, [{ x: 52, y: 30, w: 150, h: 34 }, { x: 1640, y: 30, w: 228, h: 30 }, { x: 52, y: 900, w: 700, h: 120 }, { x: 1580, y: 840, w: 290, h: 180 }]],
]
for (const [W, H, dpr, quiet] of cases) {
  const L = layoutBoard(W, H, quiet, dpr, "KEDHAR")
  const tag = W + "x" + H + "@" + dpr
  assert.equal(L.pDev, Math.round(L.pDev), tag + ": pitch is a whole number of device pixels")
  assert.ok(Math.abs(L.pitch * dpr - L.pDev) < 1e-9, tag + ": css pitch matches device pitch")
  assert.ok(L.pitch >= 7.5, tag + ": a switch stays big enough to read as a switch, " + L.pitch)
  assert.ok(L.word.w / W >= 0.6, tag + ": the word spans at least 60% of the width, " + (L.word.w / W).toFixed(2))
  assert.ok(Math.abs(L.word.x + L.word.w / 2 - W / 2) <= L.pitch / 2 + 0.01, tag + ": the word is centred to half a switch")
  for (const q of quiet) assert.ok(!hit(L.word, q), tag + ": the word stays clear of the copy")
  for (const i of L.lit) assert.equal(L.quiet[i], 0, tag + ": no letter cell is silenced")
  const bm = wordBitmap("KEDHAR", L.lines)
  assert.equal(L.lit.length, bm.on.length, tag + ": every letter cell is on the board")
  assert.ok(L.ox >= 0 && L.ox < L.pitch, tag + ": whole columns, centred")
  assert.ok(L.oy + L.rows * L.pitch <= H + 1e-6, tag + ": no row hangs off the bottom")
  // every cell touching a quiet box is empty
  for (const q of quiet)
    for (let r = 0; r < L.rows; r++)
      for (let c = 0; c < L.cols; c++) {
        const cell = { x: L.ox + c * L.pitch, y: L.oy + r * L.pitch, w: L.pitch, h: L.pitch }
        const qq = W < 600 ? { x: 0, y: q.y, w: W, h: q.h } : q
        if (hit(cell, qq)) assert.equal(L.quiet[r * L.cols + c], 1, tag + ": a switch under the copy at " + c + "," + r)
      }
}
assert.equal(layoutBoard(390, 844, [], 3, "KEDHAR").lines, 2, "a phone stacks the word on two lines")
assert.equal(layoutBoard(1440, 900, [], 1, "KEDHAR").lines, 1, "a desktop keeps it on one")

// motion
assert.equal(clamp01(-1), 0)
assert.equal(clamp01(2), 1)
assert.ok(Math.abs(damp(0, 1, 0.032, 0.45) - damp(damp(0, 1, 0.016, 0.45), 1, 0.016, 0.45)) < 1e-12, "damping is frame-rate independent")
assert.equal(easeInOut(0), 0)
assert.equal(easeInOut(1), 1)
for (let t = 0.05; t <= 1; t += 0.05) assert.ok(easeInOut(t) >= easeInOut(t - 0.05), "the flip never goes back")
assert.ok(FLIP >= 0.3 && FLIP <= 0.45, "a flip is quick but never snappy")
for (let c = 1; c < 47; c++) assert.ok(waveDelay(c, 0, 0, 47) > waveDelay(c - 1, 0, 0, 47), "the opening wave runs left to right")
assert.ok(waveDelay(46, 12, 0, 47) < 1.6, "the wave finishes inside 1.6 s")
assert.equal(payNext("idle"), "busy")
assert.equal(payNext("busy"), "busy", "pressing while busy changes nothing")
assert.equal(payNext("done"), "idle", "a press on Paid resets the demo")
assert.equal(stepProgress(900, 900), 0, "a step below the fold is off")
assert.equal(stepProgress(400, 900), 1, "a step past the middle is on")
assert.match(src, /if \(Math\.abs\(next - target\) < 0\.002\) next = target/, "step damping snaps home instead of stalling short of 1")
assert.match(src, /const waving = !still && clock < waveAt \+ 2/, "relayouts during the opening wave keep its timing")
assert.match(src, /<rect x="0" y="0" width=\{X\(reach\.current\) \+ 1\.5\}/, "the chart line is drawn up to the dot, never behind or ahead of it")
assert.match(src, /armed=\{fontsOk\}/, "the board waits for the web fonts, so its quiet zones never jump")

// ---- copy -----------------------------------------------------------------
assert.match(src, /Client 1[\s\S]*Client 2[\s\S]*Client 3/, "placeholder clients")
assert.match(src, /Project 01[\s\S]*Project 02/, "placeholder projects")
assert.match(src, /email = "hello@example\.com"/, "placeholder email")
assert.doesNotMatch(src + readme + demo, /\b(kopp|roam|instagram|framer)\b|Less rush|open road|Eyebrow/i, "no reference identifiers or lifted lines")
assert.match(readme, /its job:[\s\S]*its job:[\s\S]*its job:/i, "each interaction states its job in the README")
console.log("switchboard-folio-template: ok")
