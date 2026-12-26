// Install-safety and drawing-geometry checks for components/isometric-portfolio-template.
// Run: node tests/isometric-portfolio-template.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/isometric-portfolio-template/", import.meta.url)
const src = readFileSync(new URL("isometric-portfolio-template.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")

// ---- install safety ------------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual([...new Set(imports)], ["react", "react-dom"], "react only")
for (const f of readdirSync(dir)) assert.ok(/^(isometric-portfolio-template\.tsx|demo\.tsx|README\.md)$/.test(f), "unexpected file: " + f)
assert.ok(demo.includes('from "@/components/ui/isometric-portfolio-template"'))
assert.ok(src.includes('height = "100svh"'), "definite default height")
assert.doesNotMatch(src + demo, /className=["'][^"']*\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /@import|@font-face|fetch\(/, "no fetches, no CSS imports")
for (const m of src.matchAll(/https?:\/\/[^"'`\s)]+/g))
  assert.match(m[0], /^(https:\/\/(kedhar-components\.pages\.dev\/|fonts\.googleapis\.com\/css2|github\.com\/Kedhareswer$|21st\.dev\/@kedhareswer$)|http:\/\/www\.w3\.org\/2000\/svg$)/, "unexpected remote: " + m[0])

const css = src.match(/const CSS = `([\s\S]*?)`/)[1].replace(/\/\*[\s\S]*?\*\//g, "")
assert.doesNotMatch(css, /\$\{/, "no template holes in the CSS")
for (const bad of [/(^|[},])\s*\*\s*\{/, /(^|[},])\s*body\s*\{/, /:root/, /(^|[},])\s*html\s*\{/]) assert.doesNotMatch(css, bad, "bare reset: " + bad)
assert.ok(css.includes("prefers-reduced-motion") && css.includes("@container"), "reduced motion and container queries")
assert.ok(css.includes(".ipt-root :where(img,video,canvas,svg){display:block;max-width:none}"), "Preflight's max-width is undone")

// 21st's CLI tokenizer hangs on generics before the first JSX close tag.
assert.doesNotMatch(src.slice(0, src.indexOf("</")), /use(State|Ref|Memo|Callback)<|Partial<|Record<|Array<|Map<|ReturnType<|React\.[A-Za-z]+</, "no generics before the JSX")
assert.ok(src.includes("useState(false)") && src.includes('{sound ? "Sound on" : "Sound off"}'), "sound starts off, with a visible switch")
for (const gone of ["cancelAnimationFrame(raf)", "ro.disconnect()", "mo.disconnect()", "audio.close()", 'root.removeEventListener("pointermove", move)'])
  assert.ok(src.includes(gone), "cleanup is missing " + gone)

// ---- drawing geometry ----------------------------------------------------------
const region = src.slice(src.indexOf("// #region logic"), src.indexOf("// #endregion logic"))
const L = new Function(stripTypeScriptTypes(region) + "\nreturn { GLYPHS, parseGlyph, layoutWord, camera, fitUnit, walls, hatch, ripple, pitchOf, sumWeeks, sampleDays, toneOf, ISO_YAW, ISO_PITCH }")()
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + " is not " + b)

const area = (l) => l.reduce((s, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return s + x * v - u * y }, 0) / 2
for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") {
  assert.ok(L.GLYPHS[ch], "no glyph for " + ch)
  L.parseGlyph(L.GLYPHS[ch]).forEach((loop, i) => {
    assert.ok(i ? area(loop) < 0 : area(loop) > 0, ch + ": loop " + i + " runs the wrong way, so its walls would face inwards")
    for (const [x, y] of loop) assert.ok(x >= 0 && x <= 4 && y >= 0 && y <= 5, ch + " leaves its 4 x 5 cell")
  })
}

const one = L.layoutWord("Kedhar", 1), two = L.layoutWord("Kedhar", 2)
assert.deepEqual([one.w, one.d, two.w, two.d], [29, 5, 14, 11])
assert.equal(L.layoutWord("k-n!", 1).letters.length, 2, "characters without a glyph are skipped")

// isometric: the three axes foreshorten alike
const c = L.camera(L.ISO_YAW, L.ISO_PITCH, 10, 0, 0, 0, 0, 0)
const len = (p) => Math.hypot(...p)
near(len(c.at(1, 0, 0)), len(c.at(0, 1, 0))); near(len(c.at(1, 0, 0)), len(c.at(0, 0, 1)))
const top = L.camera(0, Math.PI / 2, 10, 5, 5, 0, 0, 0).at(2, 3, 9)
near(top[0], 25); near(top[1], 35)

// a fitted word stays inside its box
const u = L.fitUnit(one.w, one.d, 3, 800, 400, true), k = L.camera(L.ISO_YAW, L.ISO_PITCH, u, 0, 0, one.w / 2, one.d / 2, 1.5)
const pts = [0, one.w].flatMap((x) => [0, one.d].flatMap((y) => [0, 3].map((z) => k.at(x, y, z))))
for (const a of [0, 1]) assert.ok(Math.max(...pts.map((p) => p[a])) - Math.min(...pts.map((p) => p[a])) <= [800, 400][a] + 1e-6, "the word overflows its box")

const w = L.walls(one.letters[0], c.ca, c.sa)
assert.ok(w.length && w.every((f, i) => -f.n[0] * c.sa + f.n[1] * c.ca > 0 && (!i || w[i - 1].z <= f.z)), "only walls that face us, far to near")
for (const [a, z0, b, z1] of L.hatch(0.3, 2, 1.5, 0.2)) {
  assert.ok([a, b].every((v) => v >= -1e-9 && v <= 2 + 1e-9) && [z0, z1].every((v) => v >= 0 && v <= 1.5), "hatching leaves the wall")
  near(a + z0, b + z1)
}

assert.equal(L.ripple(0.05, 3), 0, "the dip has not reached the third letter yet")
assert.ok(L.ripple(0.2, 0) > L.ripple(0.285, 1) && L.ripple(0.285, 1) > 0, "it weakens as it travels")
near(L.pitchOf(0, 0, 4), 220); near(L.pitchOf(4, 0, 4), 880)

const days = L.sampleDays()
assert.equal(days.length, 364)
assert.deepEqual(days, L.sampleDays(), "sample data is the same on server and client")
assert.equal(L.sumWeeks(days, 0, 51), days.reduce((s, v) => s + v, 0))
assert.equal(L.sumWeeks(days, 3, 3), days.slice(21, 28).reduce((s, v) => s + v, 0))
assert.deepEqual([L.toneOf(0, 10), L.toneOf(1, 10), L.toneOf(10, 10)], [0, 1, 4])

console.log("isometric-portfolio-template: ok")
