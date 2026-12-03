// Install-safety and behaviour check for components/reading-morph-card.
// Run: node tests/reading-morph-card.test.mjs
import assert from "node:assert/strict"
import { readFileSync, statSync } from "node:fs"

const src = readFileSync(new URL("../components/reading-morph-card/reading-morph-card.tsx", import.meta.url), "utf8")
const demo = readFileSync(new URL("../components/reading-morph-card/demo.tsx", import.meta.url), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.match(src, /height = "544px"/, "card height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /`/, "no backticks in the file")
assert.doesNotMatch(src, /\$\{/, "no ${ in the file")
assert.doesNotMatch(src, /(^|[{}"])\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")
assert.match(demo, /from "@\/components\/ui\/reading-morph-card"/, "demo imports the installed path")
assert.match(demo, /height: "min\(100svh, 1200px\)"/, "demo fills and centres in the viewport, capped so 21st never renders it huge")
assert.ok(tsconfig.includes('"@/components/ui/reading-morph-card"'), "tsconfig needs its paths line")
assert.ok(!/var\(--color-/.test(src), "fixed palette: it never inherits host tokens")
const imports = src.match(/^import .* from "([^"]+)"/gm) || []
assert.deepEqual(imports.map((l) => l.replace(/.*from "/, "").replace(/"$/, "")), ["react"], "React is the only import")
assert.ok(src.includes(".rmc-card img{max-width:none}") && src.includes('maxWidth: "none"'), "Preflight guard on the scenes")
assert.ok(src.includes("width={1536}") && src.includes("height={1024}"), "scenes carry explicit width/height")
assert.doesNotMatch(src, /scale\(/, "nothing is enlarged with transform: scale")

// Scenes come from the catalog site and exist locally.
for (let i = 1; i <= 5; i++) {
  assert.ok(src.includes('"scene-' + i + '.webp"'), "scene " + i + " referenced")
  assert.ok(statSync(new URL("../dev/public/reading-morph-card/scene-" + i + ".webp", import.meta.url)).size > 20000, "scene-" + i + ".webp present")
}
assert.ok(src.includes('"https://kedhar-components.pages.dev/reading-morph-card/"'), "scenes from the catalog")
const hosts = new Set((src.match(/https:\/\/[a-z0-9.-]+/gi) || []).map((u) => u.toLowerCase()))
for (const h of hosts) assert.ok(["https://kedhar-components.pages.dev", "https://fonts.googleapis.com"].includes(h), "unexpected host " + h)
for (const banned of [/dune/i, /herbert/i, /messiah/i, /threshold/i, /ash and cloud/i, /elias/i, /\bwren\b/i])
  assert.doesNotMatch(src + demo, banned, "no reference identifiers: " + banned)

// The morph: measured ghost faces, no crossfaded layouts, no scale, reversible spring.
assert.ok(src.includes('className="rmc-ghost rmc-ghost-a" aria-hidden="true"') && src.includes('className="rmc-ghost rmc-ghost-b" aria-hidden="true"'), "two hidden ghost faces")
assert.ok(src.includes(".rmc-ghost{position:absolute;inset:0;visibility:hidden;pointer-events:none"), "ghosts are never shown")
assert.ok(src.includes('L.title.style.fontSize = lerp(25, 29, mt) + "px"'), "the title grows by font size, not scale")
assert.ok(src.includes('className="rmc-inkd" aria-hidden="true"') && src.includes("ink(L.title, t, fb)") && src.includes("ink(el, r, fb)"), "text carries two inks clipped at the frame edge")
assert.ok(src.includes("frame: [{ x: -1, y: -1, w: cr.width + 2, h: cr.height + 2 }"), "the rest frame overhangs the card so no card colour shows at its edge")
assert.ok(src.includes('L.frame.style.width = f.w + "px"') && src.includes('L.frame.style.height = f.h + "px"'), "the frame is laid out at its on-screen size")
assert.ok(src.includes("lerp(R_OUT + 1, R_IN, mf)") && src.includes("const R_IN = R_OUT - INSET"), "inner radius = outer radius - inset")
assert.ok(src.includes("const syn = seg(m, 0.84, 1)") && src.includes("const ctl = seg(m, 0.9, 1)"), "synopsis, then controls, arrive after the frame settles")
assert.ok(src.includes("const mt = lead(m, 2.4)") && src.includes("const mb = lead(m, 3)"), "text and button lead the frame")
assert.ok(src.includes("document.fonts.ready") && src.includes("new ResizeObserver"), "re-measures after fonts and on resize")
assert.doesNotMatch(src, /transition:[^;"]*(transform|width|height|top|left)/, "no CSS transitions fight the spring")

// Interaction.
assert.ok(src.includes('if (e.pointerType === "mouse") setHovered(true)'), "hover only from a mouse")
assert.ok(src.includes('matches(":focus-visible")'), "keyboard focus opens it, a mouse click on a control does not")
assert.ok(src.includes('if ((e.target as Element).closest("button")) return'), "taps on controls do not toggle")
assert.ok(src.includes("setTapped((v) => !v)"), "a tap toggles")
assert.ok(src.includes('e.key === "Escape"') && src.includes('e.key === "ArrowRight"'), "Escape closes, arrows page the carousel")
assert.ok(src.includes('"(prefers-reduced-motion: reduce)"') && src.includes("if (st.reduced)"), "honours reduced motion")

// --- motion maths, executed -------------------------------------------------
const start = src.indexOf("// #region motion")
const end = src.indexOf("// #endregion motion")
assert.ok(start > 0 && end > start, "motion region present")
const body = src.slice(start, end).replace(/export /g, "").replace(/: number/g, "")
const { lerp, seg, springStep, ringOffset, inkCut, lead } = new Function(body + "\nreturn { lerp, seg, springStep, ringOffset, inkCut, lead }")()
assert.equal(lerp(10, 20, 0.5), 15)
assert.equal(seg(0.5, 0, 1), 0.5)
assert.equal(seg(-1, 0, 1), 0)
assert.equal(seg(2, 0, 1), 1)
// The spring reaches its target without overshoot, and reverses from mid-flight.
let x = 0, v = 0, peak = 0
for (let i = 0; i < 120; i++) { ;[x, v] = springStep(x, v, 1, 6, 1 / 60); peak = Math.max(peak, x) }
assert.ok(Math.abs(x - 1) < 1e-3 && peak <= 1 + 1e-9, "settles on 1 with no overshoot")
x = 0; v = 0
for (let i = 0; i < 12; i++) [x, v] = springStep(x, v, 1, 6, 1 / 60)
const mid = x
;[x, v] = springStep(x, v, 0, 6, 1 / 60)
assert.ok(mid > 0.05 && mid < 0.95 && Math.abs(x - mid) < 0.05, "reversal is continuous, no jump")
// The carousel is a ring: from the last slide, the first is one step to the right.
assert.equal(ringOffset(0, 4, 5), 1)
assert.equal(ringOffset(4, 0, 5), -1)
assert.equal(ringOffset(2, 2, 5), 0)
assert.equal(ringOffset(0, 5.5, 5), -0.5)
// Ink split at the frame edge: [light bottom inset, dark top inset].
assert.deepEqual(inkCut(0, 20, 100), [0, 20], "wholly over the painting: all light")
assert.deepEqual(inkCut(100, 20, 100), [20, 0], "wholly on the card: all dark")
assert.deepEqual(inkCut(90, 20, 100), [10, 10], "straddling: split at the edge")
assert.equal(lead(0, 3), 0); assert.equal(lead(1, 3), 1); assert.ok(lead(0.5, 3) > 0.5, "lead runs ahead")

console.log("reading-morph-card: all checks passed")
