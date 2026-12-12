// Runnable check for components/peelback-folio-template: install safety, the peel geometry, the motion helpers
// and the copy.
// Run: node tests/peelback-folio-template.test.mjs
//
// What breaks silently here: a fold that leaks paper (the flat part and the folded part must always add up to the
// sheet), a sheet that never fully lifts off (so a strip of sketch hangs over the working card forever), damping
// that stalls short of its target, a CSS selector that leaks out of .pb-root, a fifth type size, an eyebrow above a
// heading, colour inherited from the host, or the paid template pointing at a free download.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "peelback-folio-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const listing = readFileSync(new URL("../media/" + slug + "/listing.md", import.meta.url), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "@/components/ui/sunlit-cutting-mat", "@/components/ui/ink-pill-navbar", "@/components/ui/pushpin-tear-footer"], "react plus three published catalogue pieces (the mat, the nav, the footer)")
assert.match(readme, /gsap/, "the README names the nav's gsap dependency")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")

for (const d of [demo, compact]) assert.match(d, /from "@\/components\/ui\/peelback-folio-template"/, "demos import the installed path")
assert.match(demo, /height="min\(100svh, 900px\)"/, "the main demo has a bounded height")
assert.match(compact, /height="420px"/, "the compact demo fits 21st's 420 px preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /className="pb-hero" style=\{\{ minHeight: height \}\}/, "the hero takes the height prop")
assert.doesNotMatch(src + demo + compact, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]).filter((u) => !u.startsWith("http://www.w3.org/"))
assert.deepEqual(
  urls.sort(),
  [
    "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800&family=Caveat:wght@600&display=swap",
    "https://kedhar-components.pages.dev/peelback-folio-template/",
  ].sort(),
  "only the font stylesheet and the template's own image folder are fetched",
)
assert.doesNotMatch(demo + compact, /https?:\/\//, "the demos are self-contained")
for (const f of ["scissors", "roll", "pencil", "knife", "clip", "tape-a", "tape-b", "sketch-01", "sketch-02"])
  assert.ok(src.includes('"' + f + '"'), "the page uses its image " + f)
assert.match(src, /cancelAnimationFrame\(raf\)/, "loops are cancelled on unmount")
assert.match(src, /ro\.disconnect\(\)/, "ResizeObservers are released")
assert.match(src, /removeEventListener\("pointermove"/, "pointer listeners are removed")
assert.match(src, /setPointerCapture\(e\.pointerId\)\n?\s*\} catch \{\}/, "pointer capture can fail without breaking a drag")

const css = src.slice(src.indexOf("const CSS ="))
assert.doesNotMatch(css.slice(css.indexOf("`") + 1, css.lastIndexOf("`")), /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /\.pb-root\{--pb-mat:#155e46;/, "the palette lives in the scoped CSS")
assert.doesNotMatch(src.slice(0, src.indexOf("const CSS =")), /"--pb-(mat|paper|ink|cream|orange|mint|white|soft)"/, "palette vars are never inline")
assert.match(css, /\.pb-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.match(css, /\.pb-root\{[^}]*box-sizing:border-box;width:100%/, "the root sizes itself even without Preflight")
assert.match(css, /\.pb-root img\{max-width:none/, "Preflight can't shrink the props")
assert.match(css, /\.pb-root\.is-loading \.pb-hero \*\{animation-play-state:paused!important\}/, "the hero waits under the preloader")
assert.match(css, /:focus-visible\{outline:2px solid var\(--pb-orange\)/, "keyboard focus is visible")
assert.match(css, /\.pb-sheet-svg\{[^}]*overflow:visible/, "the folded flap may leave the card while it lifts")
let rules = 0
const body = css.replace(/^const CSS =\s*`/, "").replace(/\/\*[^*]*\*\//g, "")
for (const m of body.matchAll(/(?<=^|[{}"`])\s*([^{}"`+]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^\.pb-/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 80, "the scope check saw real rules, saw " + rules)
assert.doesNotMatch(src, /data-reveal/, "hooks use our own attribute names")

// ---- type scale and eyebrows -----------------------------------------------
const sizes = new Set([...css.matchAll(/font-size:([^;}]+)/g)].map((m) => m[1]))
assert.deepEqual([...sizes].sort(), ["var(--pb-f1)", "var(--pb-f2)", "var(--pb-f3)", "var(--pb-f4)"].sort(), "four type sizes on the whole page")
assert.doesNotMatch(src, /<p className="pb-meta[^"]*">[^<]*<\/p>\s*<h2/, "no eyebrow label above a heading")
assert.equal((src.match(/className="pb-cta"/g) || []).length, 2, "one filled CTA in the hero, one in the contact note")

// ---- peel geometry ------------------------------------------------------------
const R = await liftRegion(src, "peel")
const { clamp01, damp, easeInOut, peelShape, peelPoint, progressOf, fullTravel, cornerPt, area, pinProgress, enterProgress, peelFromPin, bookNext } = R
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e
for (const [W, H] of [[400, 535], [304, 406], [720, 400], [1440, 900], [390, 844]]) {
  for (const c of ["tl", "tr", "br", "bl"]) {
    const tag = W + "x" + H + " " + c
    const C = cornerPt(W, H, c)
    assert.deepEqual(peelShape(W, H, C, C).flap, [], tag + ": an untouched sheet has no flap")
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const P = peelPoint(W, H, c, t)
      const g = peelShape(W, H, C, P)
      // the fold moves paper, never makes or loses it
      assert.ok(near(area(g.rest) + area(g.flap), W * H, W * H * 1e-6), tag + " t=" + t.toFixed(2) + ": rest + flap = the sheet")
      // every folded point lies on the far side of the fold from the corner's start
      for (const p of g.flap) assert.ok((p[0] - g.m[0]) * g.n[0] + (p[1] - g.m[1]) * g.n[1] >= -1e-6, tag + ": the flap lies over the sheet")
      assert.ok(near(progressOf(W, H, c, P), t, 0.02) || t < 0.02, tag + " t=" + t.toFixed(2) + ": the path inverts (a drag lets go where it was)")
    }
    const start = peelShape(W, H, C, peelPoint(W, H, c, 0))
    assert.ok(area(start.flap) > 0 && area(start.flap) < W * H * 0.02, tag + ": at rest a small dog-ear invites the pull")
    assert.ok(area(peelShape(W, H, C, peelPoint(W, H, c, 1)).rest) < 1e-6, tag + ": at 1 the sheet has lifted clean off")
    let prev = -1
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const a = area(peelShape(W, H, C, peelPoint(W, H, c, t)).flap)
      assert.ok(a >= prev - 1e-6, tag + ": peeling never lays paper back down")
      prev = a
    }
    assert.ok(fullTravel(W, H, c) > Math.hypot(W, H), tag + ": full travel goes past the diagonal")
  }
}

// motion
assert.equal(clamp01(-1), 0)
assert.equal(clamp01(2), 1)
assert.ok(Math.abs(damp(0, 1, 0.032, 0.5) - damp(damp(0, 1, 0.016, 0.5), 1, 0.016, 0.5)) < 1e-12, "damping is frame-rate independent")
assert.equal(easeInOut(0), 0)
assert.equal(easeInOut(1), 1)
assert.equal(pinProgress(0, 2000, 800), 0, "a pinned section starts at 0")
assert.equal(pinProgress(-1200, 2000, 800), 1, "and ends at 1 when its end meets the screen's end")
assert.equal(peelFromPin(0.1), 0, "the sketch holds still at the start of its pin")
assert.equal(peelFromPin(0.8), 1, "and is off before the pin lets go, so the card can be used in place")
assert.equal(enterProgress(900, 900), 0)
assert.equal(enterProgress(300, 900), 1)
assert.equal(bookNext("idle"), "busy")
assert.equal(bookNext("busy"), "busy", "pressing while busy changes nothing")
assert.equal(bookNext("done"), "idle", "a press on Booked starts again")
assert.ok((src.match(/if \(Math\.abs\(\w+ - goal\) < 0\.002\) \w+ = goal/g) || []).length >= 3, "damped values snap home instead of stalling short")
assert.match(src, /damp\(s\.t, goal, dt, 0\.5\)/, "the peel follows scroll with a 0.5 s time constant, never raw")
assert.match(src, /if \(label >= 100 && r\.peelT < 0\) r\.peelT = 0/, "the preloader lifts the frame its counter first reads 100")
assert.match(src, /r\.clock \+= dt/, "the counter advances by capped frame steps, so a stall pauses it instead of making it jump")

// ---- copy -----------------------------------------------------------------
assert.match(src, /Client 1[\s\S]*Client 2[\s\S]*Client 3/, "placeholder clients")
assert.match(src, /Project 01[\s\S]*Project 02/, "placeholder projects")
assert.match(src, /email = "kedhareswer\.12110626@gmail\.com"/, "his own address")
assert.doesNotMatch(src + readme + demo, /lorem|ipsum|framer|instagram|pinterest/i, "no filler and no reference identifiers")
assert.match(readme, /its job:[\s\S]*its job:[\s\S]*its job:/i, "each interaction states its job in the README")
assert.match(readme, /## Licence/, "the README carries the licence")

// ---- listing ------------------------------------------------------------------
const desc = (listing.match(/## Description\n+([\s\S]*?)\n\n/) || [])[1] || ""
const words = desc.split(/\s+/).filter(Boolean).length
assert.ok(words >= 55 && words <= 65, "the listing description is about 60 words, is " + words)
assert.doesNotMatch(listing, /source\/[a-z-]+\.zip|Download the code/i, "a paid listing never links a free download")
assert.match(listing, /## Price/, "a suggested price")
console.log("peelback-folio-template: ok")

// ---- preloader contract (once per visit, skippable, page locked, reduced-motion fade) ----------
assert.match(src, /sessionStorage\.getItem\("pb-folio-seen"\)/, "the preloader plays once per visit")
assert.match(src, /sessionStorage\.setItem\("pb-folio-seen", "1"\)/, "finishing it marks the visit")
assert.match(src, /addEventListener\("keydown", skip\)/, "any key skips it")
assert.match(src, /onPointerDown=\{skip\}/, "a click on the sheet skips it")
assert.match(src, /html\.style\.overflow = "hidden"/, "nothing scrolls under the sheet")
assert.match(src, /if \(still\) \{[\s\S]{0,200}r\.fade/, "reduced motion fades instead of peeling")
assert.match(src, /t\.style\.opacity = String\(1 - clamp01\(r\.fade \/ 0\.4\)\)/, "under reduced motion the type leaves before the sheet fades, so it never sits over the hero")
assert.match(src, /if \(typeRef\.current \|\| r\.skip\) r\.clock \+= dt/, "the count holds at 00 until its own fonts are in")
assert.match(src, /Math\.max\(0, Math\.min\(0\.05, \(now - last\) \/ 1000\)\)/, "frame steps are clamped at 0, so a stale first timestamp can't overshoot the damping")
assert.match(src, /measureText\(t\)/, "the name is fitted on glyph widths, not on a half-laid-out row")
assert.match(src, /addEventListener\?\.\("loadingdone", fit\)/, "a late font refits the name")
