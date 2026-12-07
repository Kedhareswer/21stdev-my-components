// Runnable check for components/tessel-desk-template: the install-safety rules, the motion maths and the copy.
// Run: node tests/tessel-desk-template.test.mjs
//
// What breaks silently here: a CSS selector that leaks out of .td-root, an attribute selector Chrome won't
// re-match when .is-in lands (the icons then never draw), counters that change width while they count, a wire
// helper that stops meeting its card edges, or copy that names the reference.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "tessel-desk-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit: " + statSync(file).size)
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")

assert.match(demo, /from "@\/components\/ui\/tessel-desk-template"/, "demo imports the installed path")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /className="td-hero" style=\{\{ minHeight: height \}\}/, "the hero takes the height prop")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
assert.doesNotMatch(src + demo, /https?:\/\/(?!www\.w3\.org)/, "nothing is fetched and nothing links out")
assert.match(src, /cancelAnimationFrame\(raf\)/, "loops are cancelled on unmount")
assert.match(src, /ro\.disconnect\(\)/, "the wire ResizeObserver is released")
assert.match(src, /io\.disconnect\(\)/, "the reveal observer is released")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt)
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /:where\(\.dark\) \.td-root\{--td-page:/, "a dark palette for the ?dark check")
assert.match(css, /\.td-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.doesNotMatch(css, /\.td-root (a|button|h1|h2|p|ul|li|img)[,{]/, "no bare element resets")
assert.doesNotMatch(css, /\[pathLength\]/, "drawn strokes are matched by class: Chrome never re-matches [pathLength] when an ancestor's class changes")
assert.match(css, /\.td-count>span\{grid-area:1\/1\}\.td-count-size\{visibility:hidden\}/, "counters reserve their final width")
assert.match(css, /\.td-line\{display:block;white-space:nowrap\}/, "headline lines never rewrap")
assert.match(css, /\.td-root\{[^}]*box-sizing:border-box;width:100%;padding:var\(--td-pad\)/, "the root's padding sits inside its 100% width even on a host without Preflight (else the page is 2 x padding wider than the screen)")
assert.match(css, /\.td-row-sub\{[^}]*white-space:nowrap/, "queue labels change text per state and stay on one line, so the rows never change height")
let rules = 0
const body = css.replace(/^const CSS =\s*/, "").replace(/"\s*\+\s*(SANS|MONO)\s*\+\s*"/g, "").replace(/\/\*[^*]*\*\//g, "")
for (const m of body.matchAll(/(?<=^|[{}"])\s*([^{}"+]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^(\.td-|:where\(\.dark\) \.td-)/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 150, "the scope check saw real rules, saw " + rules)

// ---- motion maths ---------------------------------------------------------
const { clamp01, damp, readProgress, wordInk, easeOut, queueStates, connector, hatch, PRE_MIN, preTarget, preCount, signOff, stepFill, activeSection } = await liftRegion(src, "motion")
// queue sign-off: the visitor moves the flagged row on, and it stays theirs
assert.equal(queueStates(signOff(0))[2], "work", "signing off moves the flagged row straight to work")
assert.equal(signOff(1), 1, "signing off outside the flag changes nothing")
assert.equal(signOff(3), 4, "it works on every lap of the cycle")
assert.deepEqual(queueStates(signOff(0) + 1), ["done", "done", "done", "work"], "the queue settles with the signed-off row shipped")
assert.match(src, /if \(reduced\(\) \|\| \(mine && \(\(k % 3\) \+ 3\) % 3 === 2\)\) return/, "after a sign-off the queue settles instead of looping back")
assert.match(src, /const waits = queueStates\(k\)\[2\] === "flag"/, "only the flagged state waits for a resting pointer or focus")
assert.match(src, /focus\(\{ preventScroll: true \}\)/, "moving focus off the disabled button never scrolls the page")
assert.match(src, /role="status"/, "the sign-off is announced")
assert.match(src, /setK\(\(n\) => \(reduced\(\) \? signOff\(n\) \+ 1 : signOff\(n\)\)\)/, "under reduced motion a sign-off ships at once (no cycle would finish it)")
assert.match(css, /\.td-row-title\{[^}]*white-space:nowrap/, "titles stay on one line, so the button can't make a row taller")
assert.match(css, /\.td-row-top\{[^}]*min-height:20px/, "the tag line reserves the button's height in every state")
// steps rail: lights in reading order and ends fully lit
for (let p = 0; p <= 1; p += 0.05) for (let i = 1; i < 4; i++) assert.ok(stepFill(p, i, 4) <= stepFill(p, i - 1, 4), "steps light in order")
assert.deepEqual([0, 1, 2, 3].map((i) => stepFill(1, i, 4)), [1, 1, 1, 1], "every step lit at the end")
assert.match(css, /\.td-col-label::before\{[^}]*margin-right:8px;[^}]*transform:scale\(0\)/, "the label tile reserves its space, so lighting it never moves the text")
assert.match(css, /\.td-col-label\{[^}]*margin-left:-14px/, "the tile hangs into the padding and the label text stays on the column's text edge")
// current section
assert.equal(activeSection([500, 900, 1500], 900), -1, "no section above the first")
assert.equal(activeSection([-200, 300, 900], 900), 1, "the last section past 40% is current")
assert.match(src, /aria-current=\{sec === i \? "location" : undefined\}/, "the current section is exposed to assistive tech")
assert.match(css, /\.td-nav\{position:sticky;top:0/, "the nav sticks, so the marker is visible while reading")
assert.match(css, /scroll-margin-top:72px/, "anchored sections land below the sticky nav")
assert.match(readme, /Its job:[\s\S]*Its job:[\s\S]*Its job:/, "each new interaction states its job in the README")
assert.equal(preTarget(0, true), 0, "the preloader starts at 0")
assert.equal(preTarget(PRE_MIN, true), 1, "it reaches 100 at PRE_MIN once the page is ready")
assert.equal(preTarget(PRE_MIN * 5, false), 0.86, "it holds at 86 while the page is still loading")
for (let t = 0.1; t < PRE_MIN; t += 0.1) assert.ok(preTarget(t, true) >= preTarget(t - 0.1, true), "progress never goes back")
assert.deepEqual([preCount(0), preCount(0.07), preCount(0.5), preCount(1), preCount(2)], ["000", "007", "050", "100", "100"], "the counter is always three digits")
assert.match(src, /preloader = true/, "the preloader is on by default")
assert.match(src, /if \(reduced\(\)\) \{ setPre\("off"\); return \}/, "reduced motion skips the preloader")
assert.match(css, /\.td-pulses,\.td-hub-ring,\.td-pre\{display:none\}/, "reduced-motion CSS hides the preloader before hydration")
assert.match(css, /\.td-root\.is-loading \.td-page \*\{animation-play-state:paused!important\}/, "the hero's entrance waits under the preloader")
assert.match(css, /\.td-pre-num\{[^}]*font-variant-numeric:tabular-nums/, "the counter's digits keep their width")
assert.equal(clamp01(-1), 0)
assert.equal(clamp01(2), 1)
assert.ok(Math.abs(damp(0, 1, 0.28, 0.28) - (1 - Math.exp(-1))) < 1e-12, "damping is exponential in time")
assert.ok(Math.abs(damp(0, 1, 0.032, 0.3) - damp(damp(0, 1, 0.016, 0.3), 1, 0.016, 0.3)) < 1e-12, "two short frames equal one long one (frame-rate independent)")
assert.equal(readProgress(900, 1100, 900), 0, "unread below the fold")
assert.equal(readProgress(100, 300, 900), 1, "fully read once it sits in the upper half")
assert.ok(readProgress(500, 700, 900) > 0 && readProgress(500, 700, 900) < 1, "mid-way while it crosses")
for (let p = 0; p <= 1; p += 0.05) for (let i = 1; i < 20; i++) assert.ok(wordInk(p, i, 20) <= wordInk(p, i - 1, 20), "words ink in reading order")
assert.ok(Array.from({ length: 20 }, (_, i) => wordInk(1, i, 20)).every((v) => v === 1), "every word is fully inked at the end")
assert.equal(easeOut(0), 0)
assert.equal(easeOut(1), 1)
assert.equal(easeOut(3), 1, "counters stop at their value")
assert.deepEqual(queueStates(0), ["done", "done", "flag", "wait"], "the queue opens with one flagged item")
assert.deepEqual(queueStates(3), queueStates(0), "the queue cycle loops")
assert.deepEqual(queueStates(-1), queueStates(2), "negative phases wrap")
for (let k = 0; k < 3; k++) assert.equal(queueStates(k).filter((s) => s === "flag").length <= 1, true, "never more than one flag")
const nums = (d) => d.match(/-?[\d.]+/g).map(Number)
const h = nums(connector(10, 20, 110, 80, false))
assert.deepEqual([h[0], h[1], h.at(-2), h.at(-1)], [10, 20, 110, 80], "horizontal wire meets both ends")
assert.deepEqual([h[3], h[5]], [20, 80], "horizontal wire leaves and arrives level")
const v = nums(connector(50, 0, 50, 200, true))
assert.deepEqual([v[2], v[4]], [50, 50], "vertical wire leaves and arrives straight")
const bars = hatch(72)
assert.equal(bars.length, 72)
assert.ok(bars.every((b, i) => i === 0 || b > bars[i - 1]), "the curve only rises")
assert.ok(bars[0] > 0 && bars.at(-1) <= 1, "bars stay inside the card")

// ---- copy -----------------------------------------------------------------
assert.match(src, /Client 1[\s\S]*Client 2[\s\S]*Client 3/, "placeholder clients")
assert.match(src, /Project 01[\s\S]*Project 02/, "placeholder projects")
assert.match(src, /name = "Kedhareswer"/, "about him")
assert.match(src, /email = "hello@example\.com"/, "placeholder contact address")
const REFERENCE = [/uvexa/i, /operations/i, /\binbox\b/i, /\bagents?\b/i, /request demo/i, /open it\b/i, /forty problems/i, /best person/i, /unread message/i, /finished job/i, /start to finish/i, /what changes/i, /before every demo/i, /what counts as a request/i, /without approval/i, /setup take/i, /data kept/i, /clear your/i, /harbor|quillstack|mossbank|tern labs|oddfield|calmway/i, /approval flows/i, /charged twice/i, /delivery to friday/i, /credit of/i, /understands the request/i, /plain language/i, /your own tools/i, /full record/i, /tickets? closed/i, /resolution/i]
for (const r of REFERENCE) assert.doesNotMatch(src + readme + demo, r, "nothing from the reference: " + r)

console.log("tessel-desk-template: ok")
