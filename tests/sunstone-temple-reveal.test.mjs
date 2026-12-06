// Install-safety, choreography and camera checks for sunstone-temple-reveal.
// Run: node tests/sunstone-temple-reveal.test.mjs

import assert from "node:assert/strict"
import { readFileSync, statSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/sunstone-temple-reveal/", import.meta.url)
const src = readFileSync(new URL("sunstone-temple-reveal.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))].sort()
assert.deepEqual(urls, [
  "https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,400;1,6..96,400&family=Figtree:wght@400;500&display=swap",
  "https://kedhar-components.pages.dev/sunstone-temple-reveal/",
], "only the fonts and the image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.sst-root \{[^}]*width: 100%/, "the root fills its host")
assert.match(src, /\.sst-img \{[^}]*max-width: none/, "images override Preflight's max-width")
assert.equal((src.match(/<img /g) || []).length, (src.match(/maxWidth: "none"/g) || []).length, "every img sets maxWidth none inline")
assert.ok(src.includes("background: MAROON,") && src.includes('["--sst-cream" as string]: CREAM'), "fixed palette on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.match(src, /const u = still \? 2 :/, "reduced motion jumps straight to the final composition")
assert.ok(src.includes("data-audit-noscroll"), "a hero never scrolls")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()") && src.includes("window.clearTimeout(timer)") && src.includes('removeEventListener("pointermove"'), "loop, observer, timer and listeners torn down")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")
// nothing is enlarged with a transform: the only scale() is the shrinking disc, clamped to <= 1,
// laid out again whenever it halves and at exactly its on-screen size once the camera stops
assert.equal((src.match(/scale\(/g) || []).length, 1, "one scale(), in the disc helper")
assert.match(src, /const q = Math\.min\(1, r \/ lr\)[\s\S]{0,200}scale\(" \+ q/, "the disc only ever scales down")
assert.match(src, /r > lr \|\| r < lr \* 0\.5 \|\| \(exact && lr !== r\)/, "laid out again when it would grow, when it halves, and exactly at rest")
assert.match(src, /disc\(sphere, [^)]*u >= 1\)/, "the resting sphere is rasterised at its on-screen size")
assert.doesNotMatch(src, /filter: blur|style\.filter/, "no animated blur filters (focus is a crossfade of two identical boxes)")

const css = src.match(/const SST_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".sst-")), `unscoped selector: ${sel}`)
}

// ---- 2. Copy: about Kedhareswer, nothing lifted from the reference ---------
assert.equal((src.match(/className="sst-cta"/g) || []).length, 1, "exactly one CTA")
assert.ok(src.includes('cta = { label: "Say hello", href: "#contact" }'), "the CTA says hello")
assert.ok(src.includes('name = "Kedhar"') && ["Client 1", "Client 2", "Client 3"].every((c) => src.includes(c)), "copy is about Kedhareswer with Client placeholders")
for (const re of [/solare/i, /casa/i, /purchase/i, /timeless/i, /inspired/i, /weights/i, />\s*Intro\s*</, />\s*Story\s*</, />\s*Test\s*</, /framer/i, /made by/i])
  assert.doesNotMatch(src + demo, re, `reference identifier: ${re}`)
// nothing in the top-left corner: the nav is a centred brand and a right-hand CTA
assert.match(css, /\.sst-nav \{[^}]*justify-content: flex-end/, "nav content sits right")
assert.match(css, /\.sst-brand \{[^}]*left: 50%[^}]*translate\(-50%, -50%\)/, "brand is centred")

// ---- 3. Choreography and camera (lifted from the timeline region) ---------
const start = src.indexOf("// #region timeline")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "timeline region markers missing")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const B = h.SST_BEATS
assert.ok(B.move >= 4 && B.move <= 6, "the pull-back is slow (4-6 s)")
assert.ok(B.warm[0] < B.rise[0] && B.rise[0] < B.wipe[0] && B.wipe[0] < B.focus[0], "field warms, desert rises, temple is revealed, then focus lands")
assert.ok(B.wipe[0] - B.rise[0] >= 0.2, "the temple arrives well after the desert")
assert.ok(B.focus[0] >= B.wipe[1] - 0.08, "the far layer sharpens only once the temple covers its filled areas")
assert.ok(B.word[0] >= B.rise[0] && B.sub[0] >= 1, "wordmark fades up during the move; the subline lands after the camera stops")
assert.ok(h.sstLetter(B.word[0] + 0.1, 2, 6) > h.sstLetter(B.word[0] + 0.1, 0, 6), "letters fade up from the middle outwards")
assert.ok(h.sstLetter(B.word[1], 0, 6) === 1 && h.sstLetter(B.word[1], 5, 6) === 1, "every letter has landed by the end of its beat")
assert.ok(Math.abs(h.sstDamp(1 / 60, 0.6) * 2 - h.sstDamp(1 / 60, 0.6) ** 2 - h.sstDamp(2 / 60, 0.6)) < 1e-9, "damping is frame-rate independent")
for (const f of [h.sstEaseOut, h.sstEaseInOut]) { assert.equal(f(0), 0); assert.ok(Math.abs(f(1) - 1) < 1e-9) }
assert.equal(h.sstMix("#000000", "#ffffff", 0), "rgb(0,0,0)"); assert.equal(h.sstMix("#000000", "#ffffff", 1), "rgb(255,255,255)")

// the measured sphere (least-squares circle fit to the plate's rim)
assert.deepEqual(h.SST_PLATE, { w: 1536, h: 1024, pad: 300, sx: 767.1, sy: 585.13, sr: 91.75 })

// six audit sizes, at the default height cap (900) and the demo's (720)
const sizes = [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [674, 420]]
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e
for (const [vw, vh] of sizes) for (const cap of [900, 720]) {
  const W = vw, H = Math.min(vh, cap)
  let prevR = Infinity
  for (let i = 0; i <= 130; i++) {
    const u = i / 100
    const S = h.sstState(u, W, H)
    // the raster plate is never shown above 1:1; only the vector sphere zooms
    assert.ok(S.group.s <= 1 + 1e-9, `plate above 1:1 at ${W}x${H} u=${u}: ${S.group.s}`)
    assert.ok(S.sphere.r <= prevR + 1e-9, "the sphere only ever shrinks: one pull-back, no bounce")
    prevR = S.sphere.r
    // whenever the plate is visible, it covers the frame (no gaps at the edges)
    if (S.far > 0) {
      assert.ok(S.group.x <= 0.5 && S.group.x + S.group.w >= W - 0.5, `plate leaves a side gap at ${W}x${H} u=${u}`)
      assert.ok(S.group.y + S.group.h >= H - 0.5, `plate leaves a gap at the bottom at ${W}x${H} u=${u}`)
    }
  }
  const S0 = h.sstState(0, W, H), S1 = h.sstState(1, W, H), f = S1.f
  assert.ok(S0.sphere.r >= 0.6 * Math.max(W, H) * 0.99, "the opening frame is filled by the sphere")
  assert.ok(near(S0.sphere.y - S0.sphere.r, 0.4 * H, 1e-6), "the dome's top opens at 40% of the height")
  assert.ok(S0.far === 0 && S0.wipe === 0, "nothing but field and sphere at the start")
  // the end: the vector sphere sits exactly on the plate's (painted-out) sphere
  assert.ok(near(S1.sphere.x, f.cx) && near(S1.sphere.y, f.cy) && near(S1.sphere.r, f.r), "the sphere lands on its measured spot")
  assert.ok(near(S1.group.s, f.s), "the plate lands at its framing scale")
  assert.ok(near(S1.group.x + (h.SST_PLATE.sx + h.SST_PLATE.pad) * S1.group.s, S1.sphere.x) && near(S1.group.y + h.SST_PLATE.sy * S1.group.s, S1.sphere.y), "plate and sphere share one camera: registered at the end")
  assert.ok(S1.group.y <= 1e-9 && S1.group.y + S1.group.h >= H - 1e-9, "the final plate covers the frame vertically")
  assert.ok(near(S1.wipe, 1) && h.sstState(B.focus[1], W, H).focus === 1, "fully revealed and in focus")
}

// ---- 4. Demo, wiring, assets ------------------------------------------------
assert.match(demo, /<SunstoneTempleReveal height="min\(100svh, 720px\)" \/>/, "demo is the component alone, bounded")
assert.match(demo, /from "@\/components\/ui\/sunstone-temple-reveal"/)
assert.ok(tsconfig.includes('"@/components/ui/sunstone-temple-reveal": ["./components/sunstone-temple-reveal/sunstone-temple-reveal.tsx"]'), "tsconfig path line")
const assets = [...new Set([...src.matchAll(/assets \+ "([a-z-]+\.webp)"/g)].map((m) => m[1]))].sort()
assert.deepEqual(assets, ["far-soft.webp", "far.webp", "temple.webp"])
for (const f of assets) {
  const buf = readFileSync(new URL(`../dev/public/sunstone-temple-reveal/${f}`, import.meta.url))
  assert.equal(buf.toString("ascii", 8, 12), "WEBP", `${f} is a webp`)
  assert.ok(statSync(new URL(`../dev/public/sunstone-temple-reveal/${f}`, import.meta.url)).size > 20000, `${f} is a real image`)
}

console.log("sunstone-temple-reveal: ok")
