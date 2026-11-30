// Install-safety, motion and layout checks for components/foil-pouch-keychain.
// Run: node tests/foil-pouch-keychain.test.mjs
//
// The dot-matrix font, the spring, the drag snap and the camera fit live in the one published
// .tsx between `// #region logic` and `// #endregion`; the test lifts that region out, strips
// the types and runs it, so the logic is tested as shipped.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "foil-pouch-keychain"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three", "three/examples/jsm/utils/BufferGeometryUtils.js"], "imports")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
for (const i of imports) assert.ok(pkg.dependencies[i.split("/")[0]], i + " is declared in the root package.json")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/foil-pouch-keychain"/, "demo imports the installed path")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default FoilPouchKeychain/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /__fpk|DEBUG/, "no debug handles left in")
assert.ok(src.length < 60_000, "component stays lean, " + src.length)
assert.ok(Buffer.byteLength(demo) < 200_000, "demo under 21st's 200 kB limit")
assert.deepEqual([...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]), [], "fetches nothing: every texture is painted at runtime")

// ---------- the scoped CSS string ----------
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS")) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".fpk-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 12, "the scope check saw real rules, saw " + rules)
assert.match(flat, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
const rule = (sel) => { const at = flat.indexOf(sel + "{"); return at < 0 ? "" : flat.slice(at, flat.indexOf("}", at) + 1) }
assert.match(rule(".fpk-root"), /width:100%/, "root claims the full width inside 21st's flex wrapper")
assert.ok(!/height/.test(rule(".fpk-root")), "the root's height comes from the prop, not CSS")
assert.match(src, /height = "100svh"/, "definite default height")
assert.match(rule(".fpk-stage"), /position:absolute;left:0;right:0;top:0;bottom:0/, "the stage is pinned on all four sides")
assert.match(rule(".fpk-canvas"), /max-width:none/, "the WebGL canvas escapes Preflight's max-width")
assert.deepEqual([...flat.matchAll(/\.([a-z-]+)\{[^}]*height:\d+%/g)].map((m) => m[1]), ["fpk-canvas"], "percentage height only on the canvas")
for (const [, v] of src.matchAll(/var\((--[a-z0-9-]+)/g)) assert.fail("the stage is a fixed product-shot backdrop; no host token expected, saw " + v)

// ---------- runtime behaviour, read from source ----------
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "JS reads reduced motion")
assert.match(src, /const sw = swayRef\.current && !reduce/, "no idle sway under reduced motion")
assert.match(src, /new IntersectionObserver/, "pauses off screen")
assert.match(src, /visibilitychange/, "pauses in a hidden tab")
assert.match(src, /new ResizeObserver/, "refits on resize")
assert.match(src, /renderer\.dispose\(\)/, "disposes the renderer")
assert.match(src, /touch-action:pan-y/, "vertical page scroll still works on touch")
assert.match(src, /ArrowRight/, "keyboard can turn it")
assert.match(src, /aria-live="polite"/, "side changes are announced")
assert.match(src, /type="button" className="fpk-btn"/, "a real button flips it")

// modelled, not primitive: the figure is sculpted surfaces and lathes, no stock spheres/boxes/cylinders/cones
assert.doesNotMatch(src, /new THREE\.(Sphere|Box|Cylinder|Cone|Capsule|Dodecahedron|Icosahedron|Octahedron)Geometry/, "no primitive meshes stand in for the model")
assert.ok((src.match(/surface\(/g) || []).length >= 7, "sculpted parametric surfaces")
assert.ok((src.match(/lathe\(/g) || []).length >= 5, "lathed parts")
for (const part of ["helmet shell", "cream cap", "cat ears", "puckered lips", "hair", "eyes", "headphones", "neck collar", "X bandage", "screw eyelet"])
  assert.ok(src.toLowerCase().includes(part.toLowerCase()), "model part: " + part)

// ---------- logic, as shipped ----------
const start = src.indexOf("// #region logic")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "logic region markers")
const L = await import(
  "data:text/javascript," +
    encodeURIComponent(
      stripTypeScriptTypes(src.slice(start, end)) +
        "\nexport { GLYPHS, pixelText, pixelWidth, fitDot, spreadTracking, springStep, snapTarget, dragVelocity, sideAt, fitDistance, bagHalfWidth, smax, step, PACK_TOP, PACK_BOTTOM, PACK_W }",
    )
)

// font: every glyph is 7 rows of 5 dots
for (const [k, v] of Object.entries(L.GLYPHS)) {
  const rows = v.split(" ")
  assert.equal(rows.length, 7, "7 rows: " + k)
  assert.ok(rows.every((r) => /^[01]{5}$/.test(r)), "5 dots per row: " + k)
}
// every character in the default copy has a glyph
for (const s of ["KEDHAR", "IN ORBIT", "BY KEDHARESWER", "KEYCHAIN - SOFT PVC - 31X35MM - 24G", "HI, I'M KEDHAR", "INTERFACES THAT MOVE.", "MADE BY KEDHARESWER - 2026 - EDITION 01"])
  assert.equal(L.pixelText(s), s.toUpperCase(), "default copy fully covered: " + s)
assert.equal(L.pixelText("a~b"), "A B", "unknown characters become spaces, lowercase is lifted")
assert.equal(L.pixelWidth("AB", 1), 11, "width in dots")
assert.equal(L.pixelWidth("", 1), 0)
assert.ok(Math.abs(L.fitDot("KEDHAR", 350, 1, 99) * L.pixelWidth("KEDHAR", 1) - 350) < 1e-9, "fitDot fills the width")
assert.equal(L.fitDot("KEDHAR", 9999, 1, 20), 20, "fitDot respects its cap")
const tr = L.spreadTracking("ABCD", 400, 4, 1)
assert.ok(Math.abs((4 * 5 + 3 * tr) * 4 - 400) < 1e-9, "spreadTracking spans the width exactly")
assert.equal(L.spreadTracking("ABCDEFGHIJ", 10, 4, 1), 1, "spreadTracking never goes below its minimum")

// spring: settles on target, no blow-up on a long frame, overshoots a little when underdamped
let x = 0, v = 0, peak = 0
for (let i = 0; i < 240; i++) { [x, v] = L.springStep(x, v, Math.PI, 1 / 60, 24, 0.62); peak = Math.max(peak, x) }
assert.ok(Math.abs(x - Math.PI) < 1e-3 && Math.abs(v) < 1e-2, "spring settles on the face")
assert.ok(peak > Math.PI * 1.02 && peak < Math.PI * 1.2, "a small, bounded overshoot, like a hanging card: " + peak)
const [bx] = L.springStep(0, 0, 1, 0.5, 220, 1)
assert.ok(Number.isFinite(bx) && Math.abs(bx) < 1.5, "a stiff spring stays stable over a long frame")

// drag: snaps to a face, never throws more than one face away, velocity is clamped
assert.equal(L.snapTarget(0.4, 0), 0)
assert.equal(L.snapTarget(1.8, 0), Math.PI)
assert.equal(L.snapTarget(0.9, 6), Math.PI, "a flick past the edge carries over")
assert.equal(L.snapTarget(0.2, 1000), Math.PI, "a huge flick still only turns one face")
assert.equal(L.snapTarget(-0.2, -1000), -Math.PI)
assert.equal(L.snapTarget(Math.PI + 0.2, 1000), Math.PI * 2, "one face further, not two")
assert.equal(L.dragVelocity(22, 1, 0.0085), 14, "bursts of pointer events can't spike the throw")
assert.ok(Math.abs(L.dragVelocity(10, 16, 0.0085) - (10 * 0.0085) / 0.016) < 1e-9)
assert.equal(L.sideAt(0), "front")
assert.equal(L.sideAt(Math.PI), "back")
assert.equal(L.sideAt(-Math.PI), "back")
assert.equal(L.sideAt(4 * Math.PI), "front")

// camera fit: the pack takes 62% of the height, and never more than 80% of the width
const fov = 24
const th = Math.tan((fov * Math.PI) / 360)
const packH = L.PACK_TOP - L.PACK_BOTTOM
for (const aspect of [1440 / 900, 1920 / 1080, 1280 / 720, 1024 / 768, 390 / 844, 0.3]) {
  const visH = 2 * L.fitDistance(aspect, fov) * th
  assert.ok(packH / visH <= 0.62 + 1e-9, "height share at " + aspect.toFixed(2))
  assert.ok(L.PACK_W / (visH * aspect) <= 0.8 + 1e-9, "width share at " + aspect.toFixed(2))
}

// bag: narrower than the card everywhere, pinched at the waist
for (let y = -0.6; y > L.PACK_BOTTOM; y -= 0.05) assert.ok(L.bagHalfWidth(y) * 2 < L.PACK_W - 0.3, "bag inside the card width at " + y.toFixed(2))
assert.ok(L.bagHalfWidth(-3.6) < L.bagHalfWidth(-1.5) - 0.15, "waist pinch")
assert.equal(L.smax(0, 10, 0.1), 10)
assert.ok(L.smax(0, 0, 0.1) > 0, "smooth max rounds the join")
assert.equal(L.step(1, 0, 0), 1, "reversed step")

console.log("foil-pouch-keychain: all checks passed")
