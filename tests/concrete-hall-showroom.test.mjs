// Install-safety, choreography and camera checks for concrete-hall-showroom.
// Run: node tests/concrete-hall-showroom.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/concrete-hall-showroom/", import.meta.url)
const src = readFileSync(new URL("concrete-hall-showroom.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three"], "no dependencies beyond react and three")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))].sort()
assert.deepEqual(urls, [
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap",
  "https://kedhar-components.pages.dev/concrete-hall-showroom/",
], "only the fonts and the image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.chs-root \{[^}]*width: 100%/, "the root fills its host")
assert.match(src, /\.chs-canvas \{[^}]*width: 100%; height: 100%; max-width: none/, "the canvas survives Preflight's canvas rules")
assert.equal((src.match(/<img /g) || []).length, 0, "no DOM images (the prints are textures)")
assert.ok(src.includes("background: PAPER,") && src.includes('["--chs-cream" as string]: CREAM'), "fixed palette on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("data-audit-noscroll"), "scrolls inside itself, never the host")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback<|<T\b/, "no generics (the 21st CLI tokenizer hangs on them)")
assert.doesNotMatch(src, /scale\(/, "nothing is enlarged with a CSS transform")
// loop paused off-screen and everything torn down
for (const s of ["cancelAnimationFrame(raf)", "io.disconnect()", "ro.disconnect()", 'removeEventListener("scroll"', "disposables.forEach((d) => d.dispose())", "renderer.dispose()", "new IntersectionObserver"])
  assert.ok(src.includes(s), "teardown: " + s)
assert.ok(src.includes("io.observe(root)"), "the pause observes the root (the stage is sticky inside our own scroller)")
// every geometry, material and texture goes through keep() or is pushed to disposables
const created = [...src.matchAll(/new THREE\.(\w+(Geometry|Material|Texture)|InstancedMesh)\(/g)].length
const kept = [...src.matchAll(/keep\(new THREE\.\w+\(|keep\(loader\.load\(|disposables\.push\(steel\)/g)].length
assert.ok(kept >= created - 1, `disposed: ${kept} of ${created} GPU objects`) // the paper ShaderMaterial is kept via paperMat = keep(...)
// textures are filtered and mipmapped: never shown larger than their pixels unfiltered
assert.ok((src.match(/LinearMipmapLinearFilter/g) || []).length >= 2 && (src.match(/magFilter = THREE\.LinearFilter/g) || []).length >= 2, "mipmaps + linear filtering on every texture")
assert.ok(src.includes("anisotropy = aniso"), "anisotropic filtering on grazing surfaces")

const css = src.match(/const CHS_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@media[^{]*\{/g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".chs-")), `unscoped selector: ${sel}`)
}

// ---- 2. Copy: about Kedhareswer, nothing lifted from the reference ---------
assert.equal((src.match(/className="chs-cta"/g) || []).length, 1, "exactly one filled CTA")
assert.ok(src.includes('cta = { label: "Say hello", href: "#contact" }'), "the CTA")
assert.ok(/Kedhar/.test(src) && ["Client 1", "Client 2", "Client 3", "Project 01", "Project 02", "Project 03"].every((c) => src.includes(c)), "copy is about Kedhareswer with placeholders")
for (const re of [/discover what/i, /possible\./i, /\bTRUE\b/, /true staging/i, /case stud/i, /about us/i, /\bgallery\b/i, /creative ambition/i, /technical certainty/i, /fabrication/i, /scenic/i, /exper/i, /set builds/i, /framer/i, /made by/i])
  assert.doesNotMatch(src + demo, re, `reference identifier: ${re}`)
assert.ok(src.includes('<span className="chs-sr">{headline}</span>') && src.includes('className="chs-hw" aria-hidden="true"'), "the split headline keeps its whole text for assistive tech")

// ---- 3. Choreography ------------------------------------------------------
const start = src.indexOf("// #region timeline")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "timeline region markers missing")
const region = src.slice(start, end)
assert.doesNotMatch(region, /THREE\.|document\.|window\./, "the timeline region is pure")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(region)))
const B = h.CHS_BEATS
// no dead stretch: the union of the beats covers [0, 1] with no gap over 0.02
const spans = Object.values(B).map((b) => [b[0], b[1]]).sort((a, b) => a[0] - b[0])
let reach = 0
for (const [a, b] of spans) { assert.ok(a - reach <= 0.02 + 1e-9, `dead scroll between ${reach} and ${a}`); reach = Math.max(reach, b) }
assert.ok(reach >= 1 - 1e-9, "beats run to the end of the track")
assert.ok(B.headline[1] > B.copy[1] && B.headline[1] >= B.burn[1], "the headline burns last")
assert.ok(B.fly[0] < B.headline[1] && B.drift[0] === 0, "the camera is already moving while the page burns: one camera, the dissolve is the door")
assert.ok(B.labels[0] < B.fly[1] && B.labels[1] <= B.push[1], "labels appear as the camera arrives")
for (let n = 0; n <= 1; n += 0.1) {
  const [s, e] = h.chsBurnWindow(n, B.headline, 0.05)
  assert.ok(s >= B.headline[0] - 1e-9 && e <= B.headline[1] + 1e-9, "each glyph burns inside the headline beat")
}
assert.ok(Math.abs(h.chsDamp(1 / 60, 0.22) * 2 - h.chsDamp(1 / 60, 0.22) ** 2 - h.chsDamp(2 / 60, 0.22)) < 1e-9, "damping is frame-rate independent")
for (const f of [h.chsEaseOut, h.chsEaseInOut, h.chsSine, h.chsBurn]) { assert.equal(f(0), 0); assert.ok(Math.abs(f(1) - 1) < 1e-9) }
for (let x = 0; x < 6; x += 0.37) for (let y = 0; y < 4; y += 0.41) { const v = h.chsNoise(x, y); assert.ok(v >= 0 && v <= 1) }

// ---- 4. Camera --------------------------------------------------------------
const H = h.CHS_HALL, W = h.CHS_WORKS
for (const [w, hh] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [674, 420], [2560, 1440]]) {
  const aspect = w / hh, vfov = h.chsVfov(aspect)
  const dEnd = h.chsFitDistance(aspect, vfov, hh)
  // the prints are never drawn taller than their source pixels
  const printPx = (W.printH / (2 * dEnd * Math.tan((vfov * Math.PI) / 360))) * hh
  assert.ok(printPx <= W.srcPx, `${w}x${hh}: print drawn ${printPx.toFixed(0)}px > ${W.srcPx}px source`)
  // all three frames fit the width at the end
  const fr = h.chsFrameSize()
  const visW = 2 * dEnd * Math.tan((vfov * Math.PI) / 360) * aspect
  assert.ok(2 * W.gap + fr.w <= visW * 0.95, `${w}x${hh}: works fit the screen`)
  let prevZ = Infinity
  for (let i = 0; i <= 400; i++) {
    const p = i / 400
    const { f, push } = h.chsFlight(p)
    const c = h.chsCameraAt(f, push, dEnd)
    assert.ok(c.z <= prevZ + 1e-9, "the camera only moves forward")
    prevZ = c.z
    // it threads the doorway with room to spare
    if (Math.abs(c.z - H.zDoor) < 0.6) assert.ok(Math.abs(c.x) < H.doorHW - 0.8 && c.y < H.doorH - 1.5, `clears the door at p=${p}`)
    assert.ok(c.z > H.zBack + 1.5 && Math.abs(c.x) < H.lantern - 1 && c.y > 1 && c.y < H.roofY - 2, "never hits a wall, a column or the roof")
  }
  const last = h.chsCameraAt(1, 1, dEnd)
  assert.ok(Math.abs(last.z - (H.zBack + dEnd)) < 1e-9 && Math.abs(last.x) < 1e-9, "ends square on to the works at the fitted distance")
}
// the flight is continuous: no jump between neighbouring scroll steps
for (let i = 1; i <= 1000; i++) {
  const a = h.chsCameraAt(h.chsFlight((i - 1) / 1000).f, h.chsFlight((i - 1) / 1000).push, 6)
  const b = h.chsCameraAt(h.chsFlight(i / 1000).f, h.chsFlight(i / 1000).push, 6)
  assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 0.25, "no jump in the camera path")
}
// the shader's glazing bars are built from the same numbers as the steel
assert.ok(src.includes("MULL_STEP: HALL.mullStep") && src.includes("PORTAL: HALL.portal") && src.includes("bars.push([k * HALL.mullStep"), "light and geometry share one source")

// ---- 5. Demo + wiring -------------------------------------------------------
assert.match(demo, /<ConcreteHallShowroom height="min\(100svh, 720px\)" \/>/, "demo is the component alone, bounded")
assert.match(demo, /from "@\/components\/ui\/concrete-hall-showroom"/)
assert.ok(tsconfig.includes('"@/components/ui/concrete-hall-showroom": ["./components/concrete-hall-showroom/concrete-hall-showroom.tsx"]'), "tsconfig path line")
const assets = [...new Set([...src.matchAll(/src: "([a-z0-9-]+\.webp)"/g)].map((m) => m[1]))]
assert.equal(assets.length, 3, "three prints")
for (const f of assets) readFileSync(new URL(`../dev/public/concrete-hall-showroom/${f}`, import.meta.url))

console.log("concrete-hall-showroom: ok")
