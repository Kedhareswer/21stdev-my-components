// Runnable check for components/jelly-glass-footer: letter geometry, arch,
// damping and email maths, plus the install-safety rules.
// Run: node tests/jelly-glass-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const src = readFileSync(new URL("../components/jelly-glass-footer/jelly-glass-footer.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n")
const a = src.indexOf("// #region jelly")
const b = src.indexOf("// #endregion")
assert.ok(a > -1 && b > a, "region markers missing")
const T = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(a, b))))

// every letter of the wordmark has a shape, inside its 140 x 200 box
for (const ch of "KEDHAR") {
  const g = T.GLYPHS[ch]
  assert.ok(g && g.length, ch + " has strokes")
  for (const s of g) for (const [x, y] of s) assert.ok(x >= 0 && x <= 140 && y >= 0 && y <= 200, ch + " inside box")
  assert.match(T.glyphPath(ch), /^[ML\d. ]+$/)
}
assert.equal(T.glyphPath("?"), "")
assert.equal(T.glyphPath("k"), T.glyphPath("K"), "case-insensitive")

// the arch is a smile: middle letters lower than the ends, tilt mirrored
const p = [0, 1, 2, 3, 4, 5].map((i) => T.archPlace(i, 6))
assert.ok(p[2].y > p[0].y && p[3].y > p[5].y, "middle sits lower")
assert.ok(Math.abs(p[0].y - p[5].y) < 1e-9 && Math.abs(p[0].r + p[5].r) < 1e-9, "symmetric")
assert.equal(p[3].x - p[2].x, T.ADVANCE)

// damping is time based and bounded
assert.equal(T.damp(0, 10, 0.016, 0), 10)
assert.ok(T.damp(0, 10, 0.016, 0.5) > 0 && T.damp(0, 10, 0.016, 0.5) < 1)
assert.ok(Math.abs(T.damp(0, 10, 5, 0.5) - T.damp(0, 10, 0.1, 0.5)) < 1e-9, "dt clamped")
assert.equal(T.clamp(9, 0, 1), 1)
assert.ok(T.isEmail("a@b.co") && !T.isEmail("a@b") && !T.isEmail(""))

// install safety
assert.ok(!/h-full|height:\s*"?100%/.test(src), "no h-full / 100% height on the root")
assert.ok(/height\?: number \| string/.test(src) && /minHeight: height/.test(src), "explicit height prop")
assert.ok(/maxWidth: "none"/.test(src), "media max-width none")
assert.ok(/prefers-reduced-motion/.test(src), "reduced motion honoured")
assert.ok(!/@import|\$\{[^}]*\}[^;]*\bbody\b/.test(src) && !/(^|[,{\s])(body|:root)\s*\{/.test(src), "no global resets")
assert.ok(!/@import|<img|https?:\/\/(?!www\.w3\.org)/.test(src), "nothing fetched")
assert.ok(!/(text|bg|border)-(foreground|background)/.test(src), "no host-inherited colours")
assert.ok(!/Framer|pinterest|curfew/i.test(src), "no reference identifiers")
for (const k of ["feDiffuseLighting", "feSpecularLighting", "feTurbulence", "feDisplacementMap"]) assert.ok(src.includes(k), k)
console.log("jelly-glass-footer: ok")
