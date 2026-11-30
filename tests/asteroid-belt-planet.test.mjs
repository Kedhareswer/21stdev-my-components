// Runnable check for components/asteroid-belt-planet: the CPU-side logic that
// lays out the belt and frames the camera, and the install-safety rules the
// .tsx has to keep.
// Run: node tests/asteroid-belt-planet.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "asteroid-belt-planet"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const read = (file) => readFileSync(new URL(file, dir), "utf8").replace(/\r\n/g, "\n")
const src = read(slug + ".tsx")
const demo = read("demo.tsx")

// ---- lift the logic region (plus the defaults sanitize() falls back to) -------
const start = src.indexOf("// #region logic")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "logic region markers missing")
const region = src.slice(start, end)
assert.doesNotMatch(region, /THREE\./, "the logic region runs without three.js")
const defaults = src.slice(src.indexOf("export const BELT_PLANET_DEFAULTS"), src.indexOf("// #region logic"))
const L = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(defaults + region)))
const { dragStep, FLING_MAX, TILT_SWING, hexToRgb, approach, pointerToParallax, idleDrift, rng, angularVelocity, beltDensity, rockSize, cameraDistance, frameCenter, sanitize } = L
const D = L.BELT_PLANET_DEFAULTS

// ---- colours ------------------------------------------------------------------
assert.deepEqual(hexToRgb("#ffffff"), [1, 1, 1])
assert.deepEqual(hexToRgb("f00"), [1, 0, 0], "the # is optional")
for (const bad of ["red", "#12345", "", "rgb(1,2,3)"]) assert.deepEqual(hexToRgb(bad), [0, 0, 0], "unparseable " + JSON.stringify(bad) + " must not reach a shader as NaN")

// ---- easing and pointer ----------------------------------------------------------
assert.ok(approach(0, 1, 100, 5) <= 1, "a huge step must not overshoot")
assert.equal(approach(0.3, 1, -1, 3), 0.3, "a negative dt is a no-op")
{
  let a = 0, b = 0
  for (let i = 0; i < 60; i++) a = approach(a, 1, 1 / 60, 2)
  for (let i = 0; i < 30; i++) b = approach(b, 1, 1 / 30, 2)
  assert.ok(Math.abs(a - b) < 1e-9, "60 Hz and 30 Hz land in the same place")
}
{
  const rect = { left: 100, top: 50, width: 400, height: 200 }
  assert.deepEqual(pointerToParallax(300, 150, rect), [0, 0], "the centre is still")
  assert.deepEqual(pointerToParallax(9999, -9999, rect), [1, 1], "clamped outside the box")
  assert.ok(pointerToParallax(0, 0, { left: 0, top: 0, width: 0, height: 0 }).every(Number.isFinite), "a collapsed box must not divide by zero")
}
for (let t = 0; t < 2000; t += 0.7) assert.ok(idleDrift(t).every((v) => Math.abs(v) <= 1), "idle drift stays in range at t=" + t)

// ---- drag ---------------------------------------------------------------------------
{
  const [f, t] = dragStep(40, -20, 0, 0)
  assert.ok(f > 0 && t < 0, "drag right flings forward, drag up closes the belt")
  assert.deepEqual(dragStep(1e6, 1e6, 0, 0), [FLING_MAX, TILT_SWING], "drags are clamped")
  assert.deepEqual(dragStep(NaN, NaN, 3, 2), [3, 2], "bad input is ignored")
}
assert.ok(src.includes("setPointerCapture") && src.includes('"pointercancel"'), "drags survive leaving the box and end on cancel")
assert.ok(src.includes('touchAction: interactive ? "pan-y"'), "horizontal drags work on touch without blocking page scroll")

// ---- the belt ----------------------------------------------------------------------
{
  const a = rng(7), b = rng(7), c = rng(8)
  const sa = Array.from({ length: 20 }, a), sb = Array.from({ length: 20 }, b), sc = Array.from({ length: 20 }, c)
  assert.deepEqual(sa, sb, "a seed always builds the same belt")
  assert.notDeepEqual(sa, sc, "different seeds differ")
  assert.ok(sa.every((v) => v >= 0 && v < 1))
}
assert.ok(angularVelocity(1.3) > angularVelocity(2.4) * 2, "inner rocks orbit much faster than outer ones (Kepler)")
assert.ok(Math.abs(angularVelocity(2) / angularVelocity(1) - Math.pow(2, -1.5)) < 1e-12, "omega follows r^-1.5")
assert.equal(angularVelocity(2, 0), 0, "speed 0 freezes the orbit")
assert.equal(beltDensity(1.0, 1.22, 2.45), 0, "nothing inside the inner edge")
assert.equal(beltDensity(2.6, 1.22, 2.45), 0, "nothing past the outer edge")
assert.ok(beltDensity(1.7, 1.22, 2.45) > 0.5, "the body of the belt is dense")
{
  const sizes = Array.from({ length: 5000 }, (_, i) => rockSize((i + 0.5) / 5000))
  assert.ok(Math.min(...sizes) >= 0.006 - 1e-9 && Math.max(...sizes) <= 0.13 + 1e-9, "sizes stay within the truncation")
  const big = sizes.filter((s) => s > 0.045).length
  const small = sizes.filter((s) => s < 0.016).length
  assert.ok(small > 3000 && big > 20 && big < 400, "many small rocks, a handful of big ones (" + small + " small, " + big + " big)")
}

// ---- framing ----------------------------------------------------------------------
{
  // The belt's projected diameter at the origin, in px, must be `size` of the shorter side.
  const fov = 28
  for (const [w, h] of [[1440, 900], [390, 844], [1024, 768], [1920, 1080]]) {
    const d = cameraDistance(w, h, 0.94, 2.45, fov)
    const pxPerUnit = h / (2 * d * Math.tan((fov * Math.PI) / 360))
    const dia = 2 * 2.45 * pxPerUnit
    assert.ok(Math.abs(dia - 0.94 * Math.min(w, h)) < 1e-6, w + "x" + h + ": belt spans the shorter side (" + dia + ")")
  }
  assert.deepEqual(frameCenter([0.66, 0.47], 390, 844, 0.94), [0.5, 0.47], "portrait boxes centre the planet")
  const [x] = frameCenter([0.95, 0.5], 1440, 900, 0.94)
  assert.ok(x + (0.94 * 900) / 2 / 1440 <= 1 + 1e-9, "the belt never leaves the box sideways")
  assert.equal(frameCenter([0.66, 0.47], 1440, 900, 0.94)[0], 0.66, "wide boxes keep the requested spot")
}

// ---- parameters are clamped before they reach the GPU -------------------------------
{
  const s = sanitize({ ...D, beltInner: 0.5, beltOuter: 0.1, rocks: 1e9, levels: 99, stipple: "neon", size: NaN, center: [Infinity, 0.5] })
  assert.ok(s.beltInner > 1, "the belt never starts inside the planet")
  assert.ok(s.beltOuter > s.beltInner, "the belt has width")
  assert.ok(s.rocks <= 20000 && s.levels <= 8)
  assert.equal(s.stipple, D.stipple, "an unknown stipple falls back")
  assert.equal(s.size, D.size)
  assert.equal(s.center[0], D.center[0])
  assert.deepEqual(sanitize(D), D, "the defaults already sit inside every range")
  for (const mode of ["dither", "halftone", "none"]) assert.equal(sanitize({ ...D, stipple: mode }).stipple, mode)
}

// ---- install safety ----------------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three"], "imports")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
for (const i of imports) assert.ok(pkg.dependencies[i], i + " is declared in the root package.json")
const demoImports = [...demo.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(demoImports, ["@/components/ui/" + slug], "the demo imports only the installed path")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")

assert.match(src, /^"use client"/, "client component")
assert.doesNotMatch(src + demo, /\bh-(full|screen)\b/, "no percentage or screen heights")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.match(src, /height = "100svh"/, "the height prop defaults to a definite length")
assert.match(src, /height\?: number \| string/, "height takes px or a CSS length")
assert.match(demo, /height="min\(100svh, \d+px\)"/, "the demo fills the viewport without scrolling, capped in px for 21st's preview frame")
assert.match(demo, /className="relative w-full"/, "the demo wrapper states its width")
assert.match(src, /<canvas[\s\S]*?maxWidth: "none"/, "the absolutely positioned canvas overrides Preflight's max-width")
assert.doesNotMatch(src, /@import|^\s*(\*|body|:root|html)\s*\{/m, "no @import or global resets")
assert.doesNotMatch(src, /https?:\/\/(?!www\.w3\.org)/, "no network assets: everything is procedural")
assert.doesNotMatch(src + demo, /text-foreground|bg-foreground|bg-background/, "nothing inherits the host page's colours")
assert.equal((src.match(/getComputedStyle\(/g) || []).length, 1, "computed style is read once, for the glyph font only")
assert.match(src, /g\.font = cs\.font/, "the one computed-style read is the font")

// Rocks you can throw; text that shatters into the belt.
for (const k of ["grab:", "drag:", "release:", "rockCircle:", "burstScreen:"]) assert.ok(src.includes(k), "scene exposes " + k)
assert.ok(src.includes('querySelectorAll("[data-shatter]")') && src.includes("function glyphPoints"), "marked text is sampled glyph by glyph")
assert.ok(src.includes("k.attr.setW(k.i, 0)") && src.includes("regrow.push"), "a lifted rock leaves the belt and grows back after")
assert.ok(src.includes("premultiply(belt.quaternion)"), "a lifted rock keeps the orientation it had in the belt")
assert.match(src, /shatter = true,\s*reform = 9000/, "shatter on by default, text re-forms after 9 s")
assert.match(demo, /data-shatter/, "the demo text is breakable")
const root = src.slice(src.indexOf("<section"), src.indexOf("{failed ?"))
assert.match(root, /backgroundColor: P\.background, color: P\.ink/, "the root paints its own palette inline")

// Size from the element, not the window; pointer relative to the component.
assert.doesNotMatch(src, /innerWidth|innerHeight/, "size from the element, not the window")
assert.ok(src.includes("canvas.clientWidth") && src.includes("new ResizeObserver"), "the canvas measures its own box")
assert.ok(src.includes("Math.min(window.devicePixelRatio || 1, 2)") && src.includes("Math.min(dpr, 1.5)"), "device pixel ratio is capped")

// Motion, performance and lifecycle.
assert.ok(src.includes('matchMedia("(prefers-reduced-motion: reduce)")') && /fixedTime !== undefined \|\| reduced/.test(src), "reduced motion renders a still frame")
assert.ok(src.includes("IntersectionObserver") && src.includes('"visibilitychange"') && src.includes("document.hidden"), "pauses off screen and in hidden tabs")
assert.ok(src.includes("webglcontextlost") && src.includes("webglcontextrestored"), "a dropped context rebuilds")
assert.ok(src.includes("setFailed(true)") && src.includes("radial-gradient"), "a still fallback without WebGL")
for (const gone of ["cancelAnimationFrame(raf)", "observer.disconnect()", "io.disconnect()", "built.dispose()", "renderer.dispose()", 'document.removeEventListener("visibilitychange", onVisibility)', 'root.removeEventListener("pointermove", onMove)']) {
  assert.ok(src.includes(gone), "cleanup is missing " + gone)
}
assert.ok(src.includes("closest(INTERACTIVE)"), "pointer tilt ignores interactive children")

// Real 3D rocks: displaced, chipped icospheres; never sphere or box stand-ins for rocks.
assert.ok(src.includes("function icosphere") && src.includes("function rockGeometry"), "rocks are built from displaced icospheres")
assert.doesNotMatch(src, /BoxGeometry|IcosahedronGeometry|DodecahedronGeometry/, "no primitive stand-ins")
assert.equal((src.match(/new THREE\.SphereGeometry/g) || []).length, 1, "the only sphere is the planet")
assert.ok(src.includes("pow(r, -1.5)"), "the shaders orbit by Kepler's law")
assert.ok(src.includes("planetShadow(") && src.includes("uBeltShadow"), "planet shadows rocks; belt shadows planet")

// ---- shader uniforms that the CPU feeds exist in some shader --------------------------
const glsl = [...src.matchAll(/const [A-Z_]+ = \/\* glsl \*\/ `([\s\S]*?)`/g)].map((m) => m[1]).join("\n")
assert.doesNotMatch(glsl, /\$\{/, "shaders are literals, no interpolation")
for (const [, u] of src.matchAll(/uniforms\.(u\w+)\.value/g)) assert.ok(new RegExp("uniform \\w+ " + u + ";").test(glsl), u + " is set but no shader declares it")

console.log(slug + ": ok")
