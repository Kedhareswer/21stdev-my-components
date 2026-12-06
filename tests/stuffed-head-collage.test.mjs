// Install-safety, timeline and peel-geometry checks for stuffed-head-collage.
// Run: node tests/stuffed-head-collage.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/stuffed-head-collage/", import.meta.url)
const src = readFileSync(new URL("stuffed-head-collage.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))]
assert.deepEqual(urls.sort(), [
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&display=swap",
  "https://kedhar-components.pages.dev/stuffed-head-collage/",
].sort(), "only the font and the image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.shc-root \{[^}]*width: 100%/, "the root fills a centring host instead of shrinking to 0px")
assert.match(src, /\.shc-img \{[^}]*max-width: none/, "images override Preflight's max-width")
assert.ok(src.includes("style={{ height, background: NAVY, color: PAPER"), "fixed palette on the root, never inherited")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("data-audit-noscroll"), "the frame never scrolls its host; it scrolls inside itself")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()"), "loop and observer torn down")
assert.ok(src.includes('removeEventListener("scroll"') && src.includes('removeEventListener("pointermove"'), "listeners torn down")
assert.ok(src.includes("Math.min(2, window.devicePixelRatio"), "canvas at device pixels")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")

// Scoped CSS
const css = src.match(/const SHC_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".shc-")), `unscoped selector: ${sel}`)
}

// ---- 2. Copy: about Kedhareswer, nothing lifted from the reference ---------
assert.equal((src.match(/className="shc-cta[ "]/g) || []).length, 1, "exactly one CTA")
assert.ok(src.includes('name = "Kedhar"') && ["Client 1", "Client 2", "Client 3", "Project 01"].every((c) => src.includes(c)), "copy is about Kedhareswer with Client placeholders")
const REFERENCE = [/trevor/i, /noah/i, /on the screen/i, /finding the extraordinary/i, /get tickets/i, /youtube/i, /(?<!@)\bmedia\b/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo, re, `lifted reference copy or identifier: ${re}`)

// ---- 3. Choreography ------------------------------------------------------
const start = src.indexOf("// #region timeline")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "timeline region markers missing")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const B = h.SHC_BEATS
// beats hand off in order, overlapping by at most a sliver
assert.ok(B.nameOut[1] - B.stuffDown[0] <= 0.021, "the name is gone before the stuff goes down")
assert.ok(B.stuffDown[0] < B.doubleTake && B.doubleTake < B.stuffDown[1], "the double take happens while the stuff goes in")
assert.ok(B.stuffDown[1] <= B.peel[0], "the stuff is inside the head before the peel starts")
assert.ok(B.titleIn[0] >= B.peel[0] + (B.peel[1] - B.peel[0]) * 0.6, "the next section arrives once most of the sticker is up")
assert.ok(B.tvIn[0] >= B.titleIn[0] && B.dropsIn[0] >= B.tvIn[0], "title, then TV, then cut-outs")
assert.ok(B.dropsIn[1] < 1, "everything has landed before the end of the track")
// the expression swap is hidden by a jolt rather than a crossfade between two faces
assert.ok(src.includes("isWow ? wow : calm") && !/globalAlpha/.test(src), "faces swap under a jolt, never blended")
// damping is frame-rate independent
assert.ok(Math.abs(h.shcDamp(1 / 60, 0.16) * 2 - (1 - Math.exp(-2 / 60 / 0.16)) - h.shcDamp(1 / 60, 0.16) ** 2) < 1e-9, "two 60 Hz steps equal one 30 Hz step")
assert.doesNotMatch(src, /\+= \([^)]*\) \* 0\.\d+/, "no per-frame lerp constants")
// easing ends where it should
for (const f of [h.shcEaseOut, h.shcEaseInOut, h.shcBack]) { assert.equal(f(0), 0); assert.ok(Math.abs(f(1) - 1) < 1e-9) }

// ---- 4. Peel geometry ------------------------------------------------------
// the fold reflection is an involution and keeps points on the fold line fixed
const { m, fx, fy, nx, ny } = h.shcFold(400, 300, -3, -2, 260)
const ref = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
const [ax, ay] = ref(...ref(123, 456))
assert.ok(Math.abs(ax - 123) < 1e-6 && Math.abs(ay - 456) < 1e-6, "reflecting twice is the identity")
const [lx, ly] = ref(fx - ny * 50, fy + nx * 50)
assert.ok(Math.abs(lx - (fx - ny * 50)) < 1e-6 && Math.abs(ly - (fy + nx * 50)) < 1e-6, "points on the fold stay put")
// the peeling corner lands exactly s along the peel direction
const [cx2, cy2] = ref(400, 300)
assert.ok(Math.abs(cx2 - (400 + nx * 260)) < 1e-6 && Math.abs(cy2 - (300 + ny * 260)) < 1e-6, "the corner folds over to distance s")

// ---- 5. Demo + wiring -------------------------------------------------------
assert.match(demo, /<StuffedHeadCollage height="min\(100svh, 720px\)" \/>/, "demo is the component alone, bounded so it never outgrows the viewport")
assert.match(demo, /from "@\/components\/ui\/stuffed-head-collage"/)
assert.ok(tsconfig.includes('"@/components/ui/stuffed-head-collage": ["./components/stuffed-head-collage/stuffed-head-collage.tsx"]'), "tsconfig path line")
// every image the component asks for exists in dev/public
const files = [...new Set([...src.matchAll(/k: "([a-z-]+)"/g)].map((m) => m[1]))].concat(["face-calm", "face-wow", "tv"])
for (const f of files) readFileSync(new URL(`../dev/public/stuffed-head-collage/${f}.webp`, import.meta.url))

console.log("stuffed-head-collage: ok")
