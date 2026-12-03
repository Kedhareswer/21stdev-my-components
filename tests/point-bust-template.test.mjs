// Runnable check for components/point-bust-template: the scroll choreography, the install-safety rules and the copy.
// Run: node tests/point-bust-template.test.mjs
//
// What breaks silently here: a CSS selector that leaks out of .pb-root, a picture the component asks for that was
// never put in dev/public, a depth image that lost its alpha mask, a scene that never hands back, or copy that
// names the reference.
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "point-bust-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three"], "react and three are the only imports")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
assert.ok(pkg.dependencies.three, "three is declared in the root package.json")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit: " + statSync(file).size)
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")

assert.match(demo, /from "@\/components\/ui\/point-bust-template"/, "demo imports the installed path")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /className="pb-stage" style=\{\{ height \}\}/, "the stage takes the height prop")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /__tl|console\.log|debugger/, "no debug handles left in")
assert.match(src, /img\.crossOrigin = "anonymous"/, "the depth image is read cross-origin (the site sends Access-Control-Allow-Origin: *)")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
assert.match(src, /renderer\?\.dispose\(\)/, "the WebGL context is released on unmount")
const urls = [...(src + demo).matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0])
assert.deepEqual([...new Set(urls)], ["https://kedhar-components.pages.dev/point-bust-template/"], "the only URL is the pictures' base")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt)
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /\.pb-root img\{max-width:none/, "guards Preflight's img max-width")
assert.match(css, /\.pb-root\{--pb-ink:[^}]*width:100%;/, "the root claims the full width")
assert.match(css, /:where\(\.dark\) \.pb-root\{--pb-page:/, "a dark palette for the ?dark check")
assert.match(css, /\.pb-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.doesNotMatch(css, /\.pb-root (a|button|h1|h2|p|ul|li)[,{]/, "no bare element resets")
let rules = 0
const body = css.replace(/^const CSS =\s*/, "").replace(/"\s*\+\s*SANS\s*\+\s*"/g, "").replace(/\/\*[^*]*\*\//g, "")
for (const m of body.matchAll(/(?<=^|[{}"])\s*([^{}"+]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^(\.pb-|:where\(\.dark\) \.pb-)/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 90, "the scope check saw real rules, saw " + rules)

// ---- choreography -----------------------------------------------------------
const { scene, seg, bayer, headLines, stride, paneY, TRACK, ANCHORS } = await liftRegion(src, "scenes")
assert.equal(seg(0, 1, 2), 0)
assert.equal(seg(3, 1, 2), 1)
assert.equal(seg(1.5, 1, 2), 0.5)
const s0 = scene(0)
assert.ok(s0.heroOut === 0 && s0.pull === 0 && s0.dolly === 0 && s0.burst === 0, "the hero starts clean")
assert.ok(s0.cards.every((c) => c === 0), "no cards on the hero")
const s2 = scene(2)
assert.equal(s2.pull, 1, "the frame is fully pulled back while the cards hold")
assert.ok(s2.cards.every((c) => c === 1), "every card has landed (sharp, at scale 1) before the hold: " + s2.cards)
assert.equal(s2.cards.length, 7, "seven glass cards")
const s4 = scene(4)
assert.ok(s4.pull === 0 && s4.dolly === 1 && s4.cards.every((c) => c === 0), "process: full bleed, close-up, cards gone")
assert.ok(s4.burst === 0, "the head is still whole beside the process copy")
const s8 = scene(TRACK - 1)
assert.ok(s8.burst === 1 && s8.build === 1, "the track ends re-formed beside the build copy")
for (let u = 0; u <= TRACK; u += 0.01) {
  const s = scene(u)
  for (const v of [s.heroOut, s.pull, s.title, s.dolly, s.memory, s.burst, s.build, ...s.cards]) assert.ok(v >= 0 && v <= 1, "state stays in [0,1] at " + u)
  assert.ok(!(s.cards.some((c) => c > 0.5) && s.memory > 0), "cards and process copy never share the stage at " + u)
  assert.ok(!(s.memory > 0 && s.memory < 1 && s.build > 0.05), "process and build never overlap at " + u)
}
assert.ok(ANCHORS.work < ANCHORS.process && ANCHORS.process < ANCHORS.build && ANCHORS.build <= TRACK - 1, "anchors run in page order")
assert.equal(scene(ANCHORS.work).cards.filter((c) => c === 1).length, 7, "the Work link lands on the settled cards")
let pattern = new Set()
for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) pattern.add(bayer(x, y))
assert.equal(pattern.size, 16, "a full 4x4 dither")
assert.ok([...pattern].every((v) => v > 0 && v < 1))
assert.deepEqual(headLines("HELLO, I'M KEDHAR", false), ["HELLO, I'M KEDHAR"])
assert.deepEqual(headLines("HELLO, I'M KEDHAR", true), ["HELLO, I'M", "KEDHAR"], "balanced two-line break on phones")
assert.deepEqual(headLines("HI\nTHERE", true), ["HI", "THERE"], "an explicit break wins")
assert.ok(Math.abs(stride(240000, 60000) - 2) < 1e-9, "stride leaves about the target count")
assert.equal(stride(10, 60000), 1, "never samples finer than a pixel")
assert.equal(Math.round(paneY(0, 800, 600, false)), 736, "panes enter from below")
assert.equal(Math.round(paneY(0.5, 800, 600, false)), 100, "a short pane settles centred to be read")
assert.ok(paneY(1, 800, 600, false) < -600, "the process pane leaves at the top")
assert.equal(Math.round(paneY(1, 800, 600, true)), 100, "the last pane rests in view")
assert.equal(Math.round(paneY(1, 800, 900, true)), -100, "a tall last pane rests bottom-aligned")

// ---- pictures ---------------------------------------------------------------
const pics = ["head.webp", "p1.webp", "p2.webp"]
for (const p of pics) {
  assert.ok(src.includes('"' + p + '"'), "component names " + p)
  const f = new URL("../dev/public/" + slug + "/" + p, import.meta.url)
  assert.ok(existsSync(f), "missing dev/public/" + slug + "/" + p)
  assert.equal(readFileSync(f).toString("ascii", 0, 4), "RIFF", p + " is a webp")
}
const head = readFileSync(new URL("../dev/public/" + slug + "/head.webp", import.meta.url))
assert.ok(head.includes(Buffer.from("VP8L")), "head.webp is lossless (lossy banding breaks the depth) and carries alpha")

// ---- copy ---------------------------------------------------------------------
assert.match(src, /Client 1[\s\S]*Client 2[\s\S]*Client 3/, "placeholder clients")
assert.match(src, /Project 01[\s\S]*Project 02/, "placeholder projects")
assert.match(src, /Kedhareswer/, "about him")
const REFERENCE = [/\bkin\b/i, /waitlist/i, /quiet place/i, /everything around you/i, /remembers, so you/i, /don't have to/i, /acts for you/i, /asks before it does/i, /golden time/i, /time saved/i, /where it lives/i, /\bremembered\b/i, /\bana\b/i, /operating system/i, /is listening/i, /private beta/i, /on-device/i, /gireesh/i, /comment .?prompt/i, /60,000 points of light/i]
for (const r of REFERENCE) assert.doesNotMatch(src + readme + demo, r, "nothing from the reference: " + r)
assert.match(readme, /## Props/, "README documents the props")

console.log(slug + ": ok")
