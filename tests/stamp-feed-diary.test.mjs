// Install-safety and printer-clock checks for components/stamp-feed-diary.
// Run: node tests/stamp-feed-diary.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "stamp-feed-diary"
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
assert.match(src, /height = "min\(100svh, 900px\)"/, "definite default height")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (the 21st tokenizer hangs on them)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".sfd-"), "unscoped selector " + part)
}
assert.match(css, /\.sfd-root\{[^}]*width:100%/, "root states its width")
assert.match(css, /\.sfd-root\{[^}]*box-sizing:border-box/, "the root itself is border-box")
assert.match(css, /\.sfd-root\{[^}]*container-type:size/, "root is the size container")
assert.match(css, /\.sfd-root\{[^}]*background:#f2efe9/, "fixed palette on the root")
assert.match(css, /img\{[^}]*max-width:none/, "images override Preflight's max-width")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "the clock stops off screen")
assert.match(src, /visibilitychange/, "resumes cleanly when the tab comes back")
assert.match(css, /@container \(max-aspect-ratio:4\/5\)\{/, "portrait frames stack the spread")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--sfd-"), "only its own variables: " + v)
// Size rules live on .sfd-stage, a child of the container, so container queries can change them.
assert.match(css, /\.sfd-stage\{[^}]*--sfd-u:/, "the unit is set below the container")
assert.doesNotMatch(css, /\.sfd-root\{[^}]*--sfd-u:/, "never on the container itself")

// --- pictures --------------------------------------------------------------------
const site = "https://kedhar-components.pages.dev/film-ridge-gallery-hero/"
assert.ok(src.includes(site), "pictures come from the deployed site")
const nums = [...src.matchAll(/^\s+\[(\d+), "/gm)].map((m) => Number(m[1]))
assert.equal(nums.length, 19, "a full roll of stamps")
assert.equal(new Set(nums).size, nums.length, "no photo prints twice in one roll")
const back = Number(src.match(/backdrop = P\((\d+)\)/)[1])
assert.ok(!nums.includes(back), "the backdrop photo is not also a stamp")
for (const n of [...nums, back]) assert.ok(existsSync(new URL("../dev/public/film-ridge-gallery-hero/photo-" + String(n).padStart(2, "0") + ".webp", import.meta.url)), "image " + n)
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb")

// --- copy: about Kedhareswer, nothing lifted from the reference --------------------
for (const re of [/wonwoo/i, /wonoveru/i, /07\.17\.1996/, /seventeen/i, /pinterest/i, /happy birthday/i]) assert.doesNotMatch(src + demo + readme, re, "nothing from the reference: " + re)
assert.match(src, /Kedhareswer/, "signed by Kedhareswer")
for (const c of ["Client 1", "Client 2", "Client 3"]) assert.ok(src.includes(c), c)
assert.equal((src.match(/className="sfd-cta"/g) || []).length, 1, "one CTA")

// --- the printer's clock -------------------------------------------------------------
const region = src.slice(src.indexOf("// #region feed"), src.indexOf("// #endregion"))
const js = stripTypeScriptTypes(region).replace(/^export /gm, "")
const F = new Function(js + "\nreturn { buildFeed, feedAt, segAt, nextClick, entryAt, PITCH, CLICK, CLICK_FAST, PRINT_H, SLIT, PAGE_H }")()
const feed = F.buildFeed(19)
assert.equal(F.CLICK, 93, "measured steady click")
assert.equal(F.CLICK_FAST, 67, "measured fast click")
assert.equal(F.PITCH, 264, "measured stamp pitch")
const clicks = feed.segs.filter((s) => s.kind === "click")
// Measured pace: the first click at 0.3 s, 17 fast clicks 0.25 s apart, then 0.367 s apart.
const gaps = clicks.slice(1).map((c, i) => +(c.t0 - clicks[i].t0).toFixed(3))
assert.equal(clicks[0].t0, 0.3, "first click")
assert.deepEqual([...new Set(gaps.slice(0, 16))], [0.25], "fast run")
assert.ok(gaps.slice(17).every((g) => Math.abs(g - 0.367) < 1e-6), "steady pace")
// The pace the reference keeps: a new stamp about every second in both runs.
const fastPace = F.CLICK_FAST / 0.25, steadyPace = F.CLICK / 0.367
assert.ok(Math.abs(fastPace - steadyPace) / steadyPace < 0.08, "near-constant pace")
assert.ok(Math.abs(F.PITCH / steadyPace - 1.0) < 0.05, "a stamp a second")
for (const c of clicks) assert.ok(c.d <= 0.2 && c.d > 0.1, "a click is a short move")
assert.ok(feed.cycle > 19 && feed.cycle < 26, "a loop of about 20-24 s for 19 stamps: " + feed.cycle)
// Continuous: every segment starts where the last one ended, and the roll only moves down.
let prev = 0
for (const g of feed.segs) { assert.ok(Math.abs(g.s0 - prev) < 1e-9, "continuous"); assert.ok(g.s1 >= g.s0, "never runs back"); prev = g.s1 }
for (let t = 0; t < feed.cycle; t += 0.01) assert.ok(F.feedAt(feed, t + 0.01) >= F.feedAt(feed, t) - 1e-9, "monotonic at " + t.toFixed(2))
// Empty page at both ends of the cycle, so the wrap never pops.
assert.equal(F.feedAt(feed, 0), 0, "starts with nothing out")
const lastTop = (s) => s - 18 * F.PITCH - F.PRINT_H
assert.ok(lastTop(feed.end) > F.PAGE_H - F.SLIT, "the last stamp has left the page before the wrap")
assert.ok(lastTop(F.buildFeed(19, 900).end) > 900 - F.SLIT, "the slide clears a taller page too")
// Holds between clicks, so jumping the clock to a click's start never jumps the roll.
for (const c of clicks) assert.ok(Math.abs(F.feedAt(feed, c.t0 - 1e-4) - c.s0) < 1e-6, "still before each click")
assert.equal(F.nextClick(feed, clicks.at(-1).t0), feed.cycle, "past the last click the next one is a new roll")
assert.equal(F.entryAt(0, 19), 0)
assert.equal(F.entryAt(F.PITCH * 5 + 20, 19), 5)
assert.equal(F.entryAt(1e6, 19), 18)

console.log("stamp-feed-diary: all checks pass")
