// Runnable check for components/pomo-saas-landing-template: install safety and the page's pure logic.
// Run: node tests/pomo-saas-landing-template.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "pomo-saas-landing-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

const imports = [...src.matchAll(/^import[\s\S]*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports.sort(), ["@/components/ui/fruit-sticker-footer", "@/components/ui/ink-pill-navbar", "@/components/ui/pomo-assistant-app-template", "@/components/ui/pomo-kit", "react"], "react, the kit, the app and the catalogue nav and footer")
assert.match(readme, /pomo-kit/, "the README names the kit dependency")
assert.match(readme, /pomo-assistant-app-template/, "the README names the app dependency")
assert.match(readme, /ink-pill-navbar/, "the README names the nav dependency")
assert.match(readme, /fruit-sticker-footer/, "the README names the footer dependency")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /height="min\(100svh, 900px\)"/, "the demo has a bounded height")
assert.match(compact, /height="420px"/, "the compact demo fits 21st's preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /props\.height \?\? "100svh"/, "height defaults to a definite length")
assert.doesNotMatch(src + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion/, "reduced motion is honoured")
assert.doesNotMatch(src.replace(/http:\/\/www\.w3\.org\/[^"']*/g, ""), /https?:\/\//, "nothing is fetched")
assert.doesNotMatch(src, /Framer|Pinterest|dribbble/i, "no reference identifiers")

const css = src.slice(src.indexOf("const CSS"), src.indexOf('.join("\\n")'))
assert.ok(css.length > 3000, "found the CSS block")
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, template holes or @import in the CSS")
assert.doesNotMatch(css, /ease-in[^-]/, "never ease-in")
assert.doesNotMatch(css, /scale\(0\)/, "nothing scales from zero")
assert.doesNotMatch(css, /stroke-dashoffset/, "the underline draws by clip, not by dash")

// every section under the hero is a set piece, not a card grid
for (const id of ["try", "sort", "care", "end"]) assert.match(src, new RegExp('id="' + id + '"'), "section #" + id)
for (const t of ["Throw the tomato", "Skip something", "Book the day", "Sort my day", "Mess it up again"]) assert.ok(src.includes(t), "play text: " + t)
assert.doesNotMatch(src, /How it works|Pick a plan/, "the stock sections are gone")
assert.match(src, /onEvent=/, "the dares listen to the live app")
assert.match(src, /IntersectionObserver/, "loops run only while their section is on screen")
assert.match(src, /user-select:none/, "dragging never selects the headline")

// the preloader plays on every load (no session gate) and grows into the hero's own red field
assert.doesNotMatch(src, /sessionStorage|localStorage/, "no visit gate: the preloader always plays")
assert.match(src, /className="pml-field pml-red"/, "the preloader field is the hero's red")
assert.match(src, /className="pml-hero pml-red"/, "the hero sits on the same red")
assert.ok(src.includes('<Letters text={stack ? "po" : "pomo"} />'), "the hero is the wordmark")
assert.match(src, /homeLetter: 1/, "the mascot stands on the first o")
assert.doesNotMatch(src, /function Closing/, "the ending is the footer toy, not a hero repeat")
assert.match(src, /scrollbar-width:none/, "no scrollbar stripe")

const L = await liftRegion(src, "pml-logic")
// the rail: 7 am to 8 pm
assert.equal(L.timeToX(7 * 60, 1300, 0), 0)
assert.equal(L.timeToX(20 * 60, 1300, 0), 1300)
assert.equal(L.timeToX(7 * 60, 1300, 40), 40)
assert.equal(L.xToTime(L.timeToX(13 * 60 + 30, 900, 30), 900, 30), 13 * 60 + 30)
assert.equal(L.xToTime(-500, 900, 30), 7 * 60, "kept on the rail")
assert.equal(L.snap15(9 * 60 + 38), 9 * 60 + 45)
assert.equal(L.snap15(9 * 60 + 37), 9 * 60 + 30)
assert.equal(L.fmtClock(14 * 60), "2:00")
assert.equal(L.hourLabel(13), "1 pm")
assert.deepEqual(L.stackRows([0, 20, 200], 60), [0, 1, 0], "a tile that would overlap goes one row up")
assert.equal(L.planLine(2).plan, "Free")
assert.equal(L.planLine(3).plan, "Plus, $6 a month")
assert.equal(L.planLine(1).count, "1 thing")
assert.equal(L.briefing([false, false, false, false, false]).length, 0)
assert.deepEqual(L.briefing([true, false, false, false, true]).map((b) => b.row), [0, 4])
assert.equal(L.daresLine(2), "2 of 3 done")
assert.match(L.bubbleLine("gym", 7 * 60), /early/i)
assert.match(L.bubbleLine("lunch", 15 * 60), /Late lunch/)
assert.match(L.bubbleLine("walk", 19 * 60 + 30), /evening/i)

console.log("pomo-saas-landing-template: ok")
