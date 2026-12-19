// Install-safety and layout checks for event-horizon-hero.
// Run: node tests/event-horizon-hero.test.mjs

import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dir = new URL("../components/event-horizon-hero/", import.meta.url)
const src = readFileSync(new URL("event-horizon-hero.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")

for (const f of readdirSync(dir))
  assert.match(f, /^(event-horizon-hero\.tsx|demo(-[a-z]+)?\.tsx|README\.md)$/, `unexpected file ${f}`)

const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /@import|https?:\/\/|data:image/, "no external hosts or embedded images")
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes('getContext("webgl2"') && src.includes("setFailed(true)") && src.includes("ehh-fallback"), "falls back without WebGL")
assert.match(src, /\.ehh-canvas\{[^}]*max-width:none/, "canvas overrides Preflight's max-width")
assert.doesNotMatch(src, /console\.|localStorage|sessionStorage|getComputedStyle/, "no logging, storage or computed colours")
assert.doesNotMatch(src, /text-foreground|bg-foreground|bg-background|var\(--color/, "palette is fixed on the root")
assert.ok(src.includes("webglcontextlost"), "handles context loss")
assert.ok(src.includes("pointermove") && src.includes("pointerdown"), "pointer interaction present")
assert.ok(src.includes("IntersectionObserver"), "pauses off-screen")
assert.ok(src.includes('className="ehh-sr"'), "the name is also a real h1 for assistive tech")
assert.doesNotMatch(src, /<h1 className="ehh-title"/, "the name is drawn into the scene, not overlaid as text")

// shader hygiene: no undefined GLSL behaviour that produced NaN blotches
const glsl = src.match(/const SCENE_FS = `([\s\S]*?)`/)[1] + src.match(/const PART_FS = `([\s\S]*?)`/)[1]
for (const m of glsl.matchAll(/smoothstep\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,/g))
  assert.ok(parseFloat(m[1]) < parseFloat(m[2]), `smoothstep edges must ascend: ${m[0]}`)
assert.doesNotMatch(glsl, /pow\(\s*\(/, "no pow() on a possibly negative base")

// CSS
const css = src.match(/const EHH_CSS = `([\s\S]*?)`/)?.[1]
assert.ok(css && !/\$\{|`/.test(css), "CSS present, no interpolation")
for (const m of css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/gm)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((x) => x.trim().startsWith(".ehh-")), `unscoped selector: ${sel}`)
}

// layout region, lifted out and run: the name on the water is wide on desktop and always fits
const region = src.match(/\/\/ #region layout([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "layout region present")
const js = region[1].replace(/: number/g, "")
const { horizonOf, radiusOf, nameWidthOf, countFor } = new Function(`${js}; return { horizonOf, radiusOf, nameWidthOf, countFor }`)()
for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [674, 420]]) {
  const hy = horizonOf(w, h), tw = nameWidthOf(w, h)
  assert.ok(tw <= 0.62 * w + 0.01, `name fits the width at ${w}x${h}`)
  assert.ok(tw / 4 * 0.5 <= 0.45 * (h - hy), `name fits the water at ${w}x${h}`)
  if (w >= 1024) assert.ok(tw >= 0.3 * w, `name spans a third or more the width at ${w}x${h}`)
  assert.ok(radiusOf(w, h) * 1.4 < hy, `ring clears the top at ${w}x${h}`)
}
assert.ok(countFor(390, 2200) < countFor(1440, 2200) / 3, "phones get far fewer particles")
assert.doesNotMatch(src, /ang \/ 1\.8/, "the name is no longer arched over the hole")

for (const [name, d, h] of [["demo", demo, "720px"], ["demo-compact", compact, "420px"]]) {
  assert.ok(d.includes(`height="${h}"`), `${name} uses a px height`)
  assert.doesNotMatch(d, /<div|<main|<button/, `${name} ships nothing but the component`)
  assert.ok(d.includes('from "@/components/ui/event-horizon-hero"'), `${name} imports the installed path`)
}
for (const bad of [/pinterest/i, /instrument serif/i, /✦/, /Faust|Acheron|Honkai/i])
  assert.doesNotMatch(src, bad, `reference identifier or slop default: ${bad}`)

console.log("event-horizon-hero: all checks passed")
