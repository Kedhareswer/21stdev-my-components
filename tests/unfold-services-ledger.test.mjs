// Install-safety, copy and choreography checks for unfold-services-ledger.
// Run: node tests/unfold-services-ledger.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/unfold-services-ledger/", import.meta.url)
const src = readFileSync(new URL("unfold-services-ledger.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))]
assert.deepEqual(urls.sort(), [
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap",
  "https://kedhar-components.pages.dev/concrete-hall-showroom/",
].sort(), "only the font and the (already deployed) image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.ulg-root \{[^}]*width: 100%/, "the root fills a centring host")
assert.match(src, /\.ulg-img \{[^}]*max-width: none/, "images override Preflight's max-width")
assert.ok(src.includes("style={{ height, background: BONE, color: INK }}"), "fixed palette on the root, never inherited")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("data-audit-noscroll"), "the frame scrolls inside itself, not its host")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()") && src.includes('removeEventListener("scroll"'), "loop, observer and listener torn down")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")
assert.doesNotMatch(src, /scale\(/, "no scaled pixels: sizes are laid out, not transformed")
assert.doesNotMatch(src, /visibility\s*[:=]|display\s*:\s*none[^;]*;[^}]*transition/, "no visibility or display swaps mid motion")

const css = src.match(/const ULG_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/gm)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".ulg-")), `unscoped selector: ${sel}`)
}
// keep text and controls out of 21st's preview corners: toolbar top-left, Preview button bottom-right
assert.doesNotMatch(css, /\.ulg-eyebrow \{[^}]*grid-column: 1/, "no text in the top-left corner")
assert.match(css, /\.ulg-cta \{[^}]*justify-self: end/, "the CTA is top right")
assert.match(css, /\.ulg-foot \{[^}]*left:/, "the counter is bottom left")

// ---- 2. Copy: about Kedhareswer, one CTA -----------------------------------
assert.equal((src.match(/className="ulg-cta"/g) || []).length, 1, "exactly one CTA")
assert.ok(["Client 1", "Client 2", "Client 3"].every((c) => src.includes(c)), "Client placeholders")
for (const re of [/kopp/i, /graphic hunters/i, /vooban/i, /grail/i, /instagram/i, /oversized blue/i, /slop/i]) {
  assert.doesNotMatch(src + demo, re, `lifted reference copy or identifier: ${re}`)
}
assert.equal(new Set([...src.matchAll(/image: "([^"]+)"/g)].map((m) => m[1])).size, 3, "three rows, three different pictures")
assert.match(tsconfig, /"@\/components\/ui\/unfold-services-ledger"/, "tsconfig path registered")
assert.match(demo, /@\/components\/ui\/unfold-services-ledger/, "demo imports the install path")

// ---- 3. Choreography -------------------------------------------------------
const start = src.indexOf("// #region choreography")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "choreography region markers missing")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
for (const n of [2, 3, 5]) {
  for (let i = 0; i < n; i++) {
    assert.equal(h.ulgActivation(i / (n - 1), i, n), 1, `row ${i} of ${n} is fully open at its own stop`)
    if (i > 0) assert.equal(h.ulgActivation((i - 1) / (n - 1), i, n), 0, `row ${i} is closed at the previous stop`)
  }
  // the room one row gives up is the room the next takes: total weight stays within a small band
  const weights = []
  for (let k = 0; k <= 200; k++) {
    const p = k / 200
    let sum = 0
    for (let i = 0; i < n; i++) sum += h.ulgGrow(h.ulgActivation(p, i, n))
    weights.push(sum)
  }
  const spread = Math.max(...weights) - Math.min(...weights)
  assert.ok(spread < 0.5 * n, `row sizes never jump (n=${n}, spread ${spread.toFixed(2)})`)
}
// monotone hand-off: while moving from stop 0 to stop 1, row 0 only closes and row 1 only opens
let prev0 = 1, prev1 = 0
for (let k = 1; k <= 100; k++) {
  const p = (k / 100) * 0.5
  const a0 = h.ulgActivation(p, 0, 3), a1 = h.ulgActivation(p, 1, 3)
  assert.ok(a0 <= prev0 + 1e-12 && a1 >= prev1 - 1e-12, "hand-off is monotone")
  prev0 = a0; prev1 = a1
}
// photo, then line, then tags; nothing lands before the row is open enough to hold it
const B = h.ULG_BEATS
assert.ok(B.photo[0] < B.line[0] && B.line[0] < B.tags[0], "photo draws open first, then the line, then the tags")
assert.ok(B.photo[1] <= B.line[1] && B.line[1] <= B.tags[1] && B.tags[1] <= 1, "everything has landed by the time the row is fully open")
assert.equal(h.ulgRange(0, B.photo), 0)
assert.equal(h.ulgRange(1, B.tags), 1)
// damping is frame-rate independent and never overshoots
const step = (dt, steps) => { let c = 0; for (let k = 0; k < steps; k++) c = h.ulgDamp(c, 1, dt); return c }
assert.ok(Math.abs(step(1 / 60, 2) - step(1 / 30, 1)) < 1e-9, "two 60 Hz steps equal one 30 Hz step")
assert.ok(step(1 / 60, 600) <= 1, "never overshoots")
assert.doesNotMatch(src, /\+= \([^)]*\) \* 0\.\d+/, "no per-frame lerp constants")
assert.ok(h.ulgTrack(3) > 1 && h.ulgTrack(3) < 4, "scroll track is a few frame heights, not a marathon")

console.log("unfold-services-ledger: all checks passed")
