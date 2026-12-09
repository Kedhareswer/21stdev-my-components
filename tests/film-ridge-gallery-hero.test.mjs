// Install-safety, motion-clock and ridge-layout checks for components/film-ridge-gallery-hero.
// Run: node tests/film-ridge-gallery-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "film-ridge-gallery-hero"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// --- 21st ships this one file: nothing may lean on this repo -------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-full.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "imports only react")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, new RegExp('from "@/components/ui/' + slug + '"'), "demo imports the installed path")
assert.match(demo, /height=\{\d+\}/, "demo passes a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "min\(100svh, 900px\)"/, "definite default height that never makes a hero scroll")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (the 21st tokenizer hangs on them)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".frg-"), "unscoped selector " + part)
}
assert.match(css, /\.frg-root\{[^}]*width:100%/, "root states its width")
assert.match(css, /\.frg-root\{[^}]*box-sizing:border-box/, "the root itself is border-box")
assert.match(css, /\.frg-root\{[^}]*container-type:size/, "root is the size container")
assert.match(css, /img\{[^}]*max-width:none/, "images override Preflight's max-width")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "the clock stops off screen")
assert.match(src, /visibilitychange/, "resumes cleanly when the tab comes back")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--frg-") || v === "--d", "only its own variables: " + v)
// 21st's preview covers the top-left with its toolbar: the left label goes on small frames.
assert.match(css, /@container \(max-width:760px\)\{[^"]*\.frg-top>span:not\(:last-child\)\{display:none\}/, "small frames keep only the counter, in the safe top-right corner")
assert.doesNotMatch(css, /\.frg-top span/, "label rules hit direct children only: the counter is a nested span and must never be hidden with them")

// --- pictures --------------------------------------------------------------------
const site = "https://kedhar-components.pages.dev/" + slug + "/"
assert.ok(src.includes(site), "pictures come from the deployed site")
const files = [...src.matchAll(/P\((\d+)\)/g)].map((m) => "photo-" + m[1].padStart(2, "0") + ".webp")
assert.ok(files.length >= 18, "a full strip of photos: " + files.length)
assert.equal(new Set(files).size, files.length, "no photo appears twice in the strip")
for (const f of files) assert.ok(existsSync(new URL("../dev/public/" + slug + "/" + f, import.meta.url)), "image " + f)
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb")

// --- copy: about Kedhareswer, nothing lifted from the reference --------------------
const REFERENCE = [/capturing every/i, /fleeting/i, /view gallery/i, /minimalist loop/i, /initial impact/i, /repeat a feeling/i, /motion design\b/i, /seamless journey/i, /visual history/i, /fragments of life/i, /infinite motion/i, /aesthetic gallery/i, /tyombera/i, /artlist/i, /motion ?array/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "nothing from the reference: " + re)
assert.match(src, /Kedhareswer/, "copy is about Kedhareswer")
assert.equal((src.match(/className="frg-cta"/g) || []).length, 1, "one CTA")

// --- the ridge and the clock (lifted and run) ---------------------------------------
const start = src.indexOf("// #region ridge")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "ridge region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))

assert.ok(Math.abs(R.GLIDES.reduce((s, g) => s + g[2], 0)) < 1e-9, "one cycle of glides sums to zero: the loop closes")
assert.ok(Math.abs(R.scheduleAt(0)) < 1e-9 && Math.abs(R.scheduleAt(R.CYCLE - 1e-6) - R.scheduleAt(0)) < 1e-6, "the clock wraps without a jump")
// each glide covers exactly its distance, and holds are still
for (const [a, b, by] of R.GLIDES) assert.ok(Math.abs(R.scheduleAt(b) - R.scheduleAt(a) - by) < 1e-6, "glide " + a + "s covers " + by + " cards")
const v = (t) => (R.scheduleAt(t + 0.005) - R.scheduleAt(t - 0.005)) / 0.01
for (const t of [6.9, 13.97, 16.5, 18.9]) assert.ok(Math.abs(v(t)) < 0.02, "still in the hold at " + t + "s: " + v(t))
// velocity is continuous (no jolt): bound the change in speed between 240 Hz samples
let worst = 0
let jolt = 0
for (let t = 0.01; t < R.CYCLE * 2; t += 1 / 240) {
  worst = Math.max(worst, Math.abs(v(t)))
  jolt = Math.max(jolt, Math.abs(v(t + 1 / 240) - v(t)))
}
assert.ok(worst < 12, "peak speed stays under 12 cards/s: " + worst.toFixed(2))
assert.ok(jolt < 0.6, "speed never jumps between frames: " + jolt.toFixed(3))
// the measured character: steady opening drift, then a burst; the return is the fastest-peaking
assert.ok(Math.abs(v(1.5) - v(2.5)) < 0.05 && Math.abs(v(1.5)) > 0.1, "the loop opens on a steady drift")
assert.ok(Math.abs(v(4.45)) < Math.abs(v(3.6)) * 0.35, "a near-stop between the two opening bursts")
assert.ok(Math.sign(v(3.6)) === -Math.sign(v(9.6)) && Math.sign(v(15.05)) === Math.sign(v(3.6)), "out, back, out again")
assert.ok(R.CYCLE >= 18 && R.CYCLE <= 21, "cycle length close to the reference's 20 s: " + R.CYCLE)

for (const n of [20, 21]) for (const d of [-30.2, -10, -0.4, 0, 9.99, 10, 33.5]) {
  const w = R.wrap(d, n)
  assert.ok(w >= -n / 2 && w < n / 2, "wrap stays within half a strip")
  assert.ok(Math.abs(((w - d) / n) - Math.round((w - d) / n)) < 1e-9, "wrap moves by whole strips only")
}
// the hill: crown highest and largest, monotonic away from the centre, symmetric
let prev = R.hill(0)
assert.equal(prev.drop, 0)
assert.equal(prev.scale, 1)
for (let x = 10; x <= 600; x += 10) {
  const h = R.hill(x)
  assert.ok(h.drop > prev.drop && h.scale <= prev.scale && h.scale <= 1, "cards sink and never grow away from the crown")
  assert.deepEqual(R.hill(-x), h, "the ridge is symmetric")
  prev = h
}
// measured on the reference (ref px, 736 wide): ~30 down at 100 out, ~63 at 195, ~144 at 270
for (const [x, want] of [[100, 30], [195, 63], [270, 144]]) assert.ok(Math.abs(R.hill(x).drop - want) < 12, "hill matches the reference at " + x)
// one area for every aspect, and nothing is ever scaled up (scale() <= 1)
for (const [w, h] of [[760, 505], [505, 760], [300, 760], [1, 1]]) {
  const s = R.cardSize(w, h)
  assert.ok(Math.abs(s.w * s.h - R.CARD_SIDE ** 2) < 1e-6 && Math.abs(s.w / s.h - w / h) < 1e-9, "card keeps its aspect at a constant area")
}
// the wrap seam stays off screen on a 1920 frame (unit 2.6 at most)
assert.ok((files.length / 2) * R.PITCH * 2.6 > 960 + R.CARD_SIDE * 2.6 * 1.6, "the loop seam is never on screen")

assert.match(src, /setPointerCapture/, "drag scrubs the strip")
assert.match(src, /Math\.exp\(-dt \/ 0\.\d+\)/, "release inertia is time-based exponential damping")
assert.match(src, /ArrowLeft/, "keyboard moves the strip")
assert.match(src, /handBack/, "whatever the visitor leaves, the clock resumes from there")

console.log(slug + ": ok")
