// Install-safety and engine check for components/starlit-meadow-card.
// Run: node tests/starlit-meadow-card.test.mjs
//
// First half: source assertions for the rules that only fail once the file is
// installed somewhere else, plus the 21st preview fit and original copy.
// Second half: lifts the "// #region engine" block out of the component and
// runs it, so the sky mask, star placement, lantern drift and easing hold.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "starlit-meadow-card"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = 560,/, "height defaults to a definite length")
assert.match(src, /aspectRatio: "3 \/ 4"/, "card keeps 3:4")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full: percentage heights collapse once installed")
// 21st's preview frame is ~674x420: a taller demo gets scrollbars.
const dh = demo.match(/height: (\d+),/)
assert.ok(dh && +dh[1] >= 400 && +dh[1] <= 440, "demo stage fits 21st's preview (400-440 px)")
const ch = demo.match(/height=\{(\d+)\}/)
assert.ok(ch && +ch[1] <= +dh[1] - 40, "card leaves room inside the stage")
assert.match(demo, /from "@\/components\/ui\/starlit-meadow-card"/, "demo imports the installed path")
assert.match(demo, /data:image\/webp;base64,/, "demo painting is inlined (no host, no cross-origin render block)")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")
assert.ok(Buffer.byteLength(demo) < 200 * 1024, "demo under 200 kB")

const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
const deps = { ...pkg.dependencies, ...pkg.devDependencies }
for (const i of imports) assert.ok(i === "react" || deps[i], "undeclared import " + i)
assert.deepEqual(imports, ["react"], "the component needs nothing but react")

// Own palette, set on the root; never the host's text colour.
assert.ok(src.includes('"--smc-ink": INK,') && src.includes('"--color-foreground": INK,'), "root sets its own palette")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle/, "never inherit host colours")

const cssAt = src.indexOf("const CSS = [")
const css = src.slice(cssAt, src.indexOf("].join", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".smc-"), "unscoped selector " + part)
}
assert.match(css, /\.smc-plane img\{[^}]*max-width:none/, "image overrides Preflight's max-width")
assert.match(css, /container-type:inline-size/, "root is the size container")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "stops work off screen")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--smc-") || v === "--gx" || v === "--gi", "only its own variables: " + v)
for (const m of css.matchAll(/scale\(([\d.]+)\)/g)) assert.ok(+m[1] <= 1, "no scale above 1: " + m[0])
// Parallax moves planes by translate only, and never past the overscan.
assert.match(src, /"translate3d\("/, "planes move by translate")
assert.match(css, /\.smc-plane\{position:absolute;inset:-4cqw/, "planes are laid out 4cqw larger on every side")

// One CTA, a real link.
assert.equal((src.match(/className="smc-cta/g) || []).length, 1, "exactly one CTA")
assert.match(src, /<a ref=\{ctaRef\} className="smc-cta smc-rise" href=\{ctaHref\}/, "CTA is a link")
assert.match(css, /\.smc-cta:focus-visible\{outline/, "CTA has a focus ring")

// Original copy: nothing lifted from the reference card.
const REFERENCE = [/work fast/i, /live slow/i, /digital reality/i, /nothing to everything/i, /vision to life/i, /sukoya/i, /send a message/i, /\bweb\b.*\bproduct\b.*\bbrand\b/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo.slice(0, 2000) + readme, re, "reference copy: " + re)

// --- engine -----------------------------------------------------------------
const region = src.match(/\/\/ #region engine\n([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "engine region present")
const js = stripTypeScriptTypes(region[1]).replace(/export /g, "")
const E = new Function(js + "\nreturn { rng, GRID, skyMask, topMask, groundMask, maskAt, makeStars, LANTERNS, LANTERN_PERIOD, lantern, follow, cover, DEPTH, OVERSCAN }")()
const n = E.GRID

// rng: deterministic, in [0, 1).
const a = E.rng(5), b = E.rng(5)
for (let i = 0; i < 100; i++) { const x = a(); assert.equal(x, b()); assert.ok(x >= 0 && x < 1) }

// Synthetic painting: blue sky on top, a cream cloud in the middle of the sky, a green hill below.
const px = new Uint8ClampedArray(n * n * 4)
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
  const i = (y * n + x) * 4
  let c = [20, 40, 90] // sky
  if (y > n * 0.3 && y < n * 0.45 && x > n * 0.2 && x < n * 0.5) c = [240, 210, 180] // cloud
  if (y >= n * 0.6) c = [40, 60, 30] // hill
  if (y >= n * 0.7 && x < 6) c = [30, 50, 110] // blue shadow under the hill (must not count as sky)
  px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255
}
const sky = E.skyMask(px)
assert.equal(sky[2 * n + 30], 1, "open sky is sky")
assert.equal(sky[Math.floor(n * 0.38) * n + 22], 0, "cloud is not sky")
assert.equal(sky[Math.floor(n * 0.5) * n + 22], 0, "under a cloud is not sky (top run only)")
assert.equal(sky[Math.floor(n * 0.8) * n + 2], 0, "blue below the hill is not sky")
assert.equal(sky[(Math.ceil(n * 0.6) - 1) * n + 40], 0, "sky is eroded one cell from the hill")
const ground = E.groundMask(px)
assert.equal(ground[Math.floor(n * 0.8) * n + 40], 1, "hill is ground")
assert.equal(ground[2 * n + 40], 0, "sky is not ground")

// maskAt: exact on cell centres, bounded.
assert.equal(E.maskAt(sky, (30 + 0.5) / n, (2 + 0.5) / n), 1)
for (let i = 0; i < 200; i++) { const v = E.maskAt(sky, Math.random(), Math.random()); assert.ok(v >= 0 && v <= 1) }

// Stars only on fully open sky, deterministic.
const stars = E.makeStars(sky, 120, 3)
assert.equal(stars.length, 120)
for (const s of stars) assert.equal(E.maskAt(sky, s.u, s.v), 1, "star on open sky")
assert.deepEqual(E.makeStars(sky, 10, 3), E.makeStars(sky, 10, 3), "same sky every visit")
assert.equal(E.makeStars(E.topMask(), 50, 1).every((s) => s.v < 0.34), true, "fallback keeps stars high")

// Lanterns: rise steadily (upwards = smaller v), fade in and out, wrap without a jump in alpha.
for (let i = 0; i < E.LANTERNS; i++) {
  let prev = null
  for (let t = 0; t < E.LANTERN_PERIOD * 2; t += 0.07) {
    const L = E.lantern(i, t, 0.36)
    assert.ok(L.v >= 0.2 - 1e-9 && L.v <= 0.5 + 1e-9, "inside the chain")
    assert.ok(L.alpha >= 0 && L.alpha <= 1)
    if (prev) {
      if (L.p > prev.p) assert.ok(L.v < prev.v, "rises")
      else assert.ok(prev.alpha < 0.02 && L.alpha < 0.02, "wraps only while invisible")
      assert.ok(Math.abs(L.alpha - prev.alpha) < 0.05, "alpha changes smoothly")
    }
    prev = L
  }
}
const spacing = Array.from({ length: E.LANTERNS }, (_, i) => E.lantern(i, 0, 0.36).p).sort((x, y) => x - y)
for (let i = 1; i < spacing.length; i++) assert.ok(Math.abs(spacing[i] - spacing[i - 1] - 1 / E.LANTERNS) < 1e-9, "evenly spaced chain")

// follow: eases, never overshoots, frame-rate independent.
let c1 = 0, c2 = 0
for (let i = 0; i < 10; i++) c1 = E.follow(c1, 1, 16)
for (let i = 0; i < 5; i++) c2 = E.follow(c2, 1, 32)
assert.ok(Math.abs(c1 - c2) < 1e-9, "same result at 60 and 30 fps")
assert.ok(c1 > 0 && c1 < 1, "no overshoot")
assert.ok(E.follow(0, 1, 70, 320) < 0.25, "a 70 ms frame moves under a quarter of the way (never snappy)")

// cover: fills the box.
const cv = E.cover(1000, 1000, 300, 250, 0.3)
assert.ok(1000 * cv.s >= 300 - 1e-9 && 1000 * cv.s >= 250 - 1e-9)
assert.ok(cv.ox <= 0 && cv.oy <= 0)

// Depth order and overscan: far < mid < near, and the painting (mid) never shows its edge.
assert.ok(E.DEPTH.far < E.DEPTH.mid && E.DEPTH.mid < E.DEPTH.near)
assert.ok(E.DEPTH.mid < E.OVERSCAN, "painting moves less than its overscan")

console.log("starlit-meadow-card: ok")
