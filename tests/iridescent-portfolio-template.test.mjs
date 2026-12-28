// Install-safety and motion-logic checks for components/iridescent-portfolio-template.
// Run: node tests/iridescent-portfolio-template.test.mjs
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "iridescent-portfolio-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")

// ---- install safety ------------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual([...new Set(imports)], ["react", "react-dom"], "react only")
for (const f of readdirSync(dir)) assert.ok([slug + ".tsx", "demo.tsx", "README.md"].includes(f), "unexpected file: " + f)
assert.ok(demo.includes('from "@/components/ui/' + slug + '"'))
assert.ok(src.includes('height = "100svh"'), "definite default height")
assert.doesNotMatch(src + demo, /className=["'][^"']*\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /@import|@font-face|fetch\(/, "no fetches, no CSS imports")
for (const m of src.matchAll(/https?:\/\/[^"'`\s)]+/g))
  assert.match(m[0], /^https:\/\/(kedhar-components\.pages\.dev\/|fonts\.googleapis\.com\/css2|github\.com\/Kedhareswer$|21st\.dev\/@kedhareswer$)/, "unexpected remote: " + m[0])
for (let n = 1; n <= 6; n++) for (const end of ["", "-b"]) assert.ok(existsSync(new URL("../dev/public/" + slug + "/project-0" + n + end + ".webp", import.meta.url)), "missing picture " + n + end)

const css = src.match(/const CSS = `([\s\S]*?)`/)[1].replace(/\/\*[\s\S]*?\*\//g, "")
assert.doesNotMatch(css, /\$\{/, "no template holes in the CSS")
for (const bad of [/(^|[},])\s*\*\s*\{/, /(^|[},])\s*body\s*\{/, /:root/, /(^|[},])\s*html\s*\{/]) assert.doesNotMatch(css, bad, "bare reset: " + bad)
assert.ok(css.includes("prefers-reduced-motion") && css.includes("@container"), "reduced motion and container queries")
for (const m of css.matchAll(/(canvas|img)\{[^}]*position:absolute[^}]*\}/g)) assert.ok(m[0].includes("max-width:none"), "Preflight would shrink " + m[0])

// 21st's CLI tokenizer hangs on generics before the first JSX close tag.
assert.doesNotMatch(src.slice(0, src.indexOf("</")), /use(State|Ref|Memo|Callback)<|Partial<|Record<|Array<|Map<|Set<|ReturnType<|React\.[A-Za-z]+</, "no generics before the JSX")
for (const gone of ["cancelAnimationFrame(raf)", "ro.disconnect()", 'el.removeEventListener("wheel", wheel)', 'window.removeEventListener("popstate", popped)', 'getExtension("WEBGL_lose_context")?.loseContext()'])
  assert.ok(src.includes(gone), "cleanup is missing " + gone)

// ---- logic ---------------------------------------------------------------------
const region = src.slice(src.indexOf("// #region logic"), src.indexOf("// #endregion"))
const L = new Function(stripTypeScriptTypes(region) + "\nreturn { LETTERS, rowsOf, strokes, passage, carry, pair, rest, routeFrom, letter }")()

for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") for (const s of L.strokes([ch]).prims) {
  assert.ok(s.every(Number.isFinite), ch + " has a broken stroke")
  const [x0, y0, x1, y1] = s[3] < 0 ? [s[0], s[1], s[0], s[1]] : s
  assert.ok(x0 >= 0 && y0 >= 0 && x1 <= 5 && y1 <= 5 && (s[3] >= 0 || (s[3] <= -1 && s[3] >= -4)), ch + " leaves its 5 x 5 cell")
}
assert.deepEqual(L.rowsOf("Kedhar", false), ["KED", "HAR"])
assert.deepEqual(L.rowsOf("Kedhar", true), ["KE", "DH", "AR"], "a phone gets three short rows")
assert.deepEqual(L.rowsOf("hello", false, true), ["HELLO"], "a wide band keeps one row")
assert.deepEqual(L.rowsOf("maya", false), ["MAYA"])
assert.deepEqual(L.rowsOf("42", false), ["K"], "a name with no letters still draws something")

// a shape starts and ends exactly on its two stops, and stretches towards the next one in between
const a = [100, 100, 50, 50], b = [700, 100, 50, 50]
assert.deepEqual(L.carry(a, b, 0), a)
assert.deepEqual(L.carry(a, b, 1), b)
const half = L.carry(a, b, 0.5)
assert.ok(half[2] > 60 && Math.abs(half[0] - 400) < 1e-6 && half[3] === 50, "it stretches along its way only")
for (let k = 0, was = -1; k <= 1.0001; k += 0.05) { const x = L.carry(a, b, k)[0]; assert.ok(x >= was - 1e-9, "it never moves backwards"); was = x }
assert.equal(L.passage(0), 0); assert.equal(L.passage(1), 1)
for (let f = 0.06; f <= 0.94; f += 0.02) assert.ok(L.passage(f + 0.02) > L.passage(f), "scrolling always moves the shape")

// letters travel only when enough of the heading is shared
assert.equal(L.pair("Project01", "Project02").length, 8)
assert.deepEqual(L.pair("Project01", "Whatido"), [])

// scrolling settles onwards, never back against the direction of travel
assert.deepEqual([L.rest(1.3, 1), L.rest(1.7, -1), L.rest(1.02, 1), L.rest(1.98, -1), L.rest(2, 1)], [2, 1, 1, 2, 2])

assert.equal(L.routeFrom("about", []), "about")
assert.equal(L.routeFrom("project-2", ["project-2"]), "project-2")
for (const odd of [undefined, null, 4, "nowhere", "__proto__"]) assert.equal(L.routeFrom(odd, ["project-2"]), "home")
assert.equal(L.letter("a@b.co", " Ann & Co ", "x\ny"), "mailto:a@b.co?subject=A%20project%20for%20Ann%20%26%20Co&body=x%0Ay")
assert.ok(L.letter("a@b.co", " ", "").includes("subject=A%20project&"))

// the shapes of the liquid
const forms = src.slice(src.indexOf("const FORMS = "), src.indexOf("/** Which shape the liquid has"))
const F = new Function(stripTypeScriptTypes(forms) + "\nreturn { FORMS, form }")()
for (let f = 1; f < F.FORMS; f++) for (const n of [9, 11]) for (let i = 0; i < n; i++) {
  const [x, y, r] = F.form(f, i, n)
  assert.ok([x, y, r].every(Number.isFinite) && r > 0.01 && r < 0.25 && Math.abs(x) < 0.75 && Math.abs(y) < 0.6, "shape " + f + " throws ball " + i + " out of place")
}
assert.ok(src.includes('className="ip-key"') && src.includes("Reshape the liquid"), "the keyboard can change the shape too")
assert.ok(src.includes('addEventListener("touchmove", finger, { passive: false })') && src.includes('removeEventListener("touchmove", finger)'), "fingers can hold a drop, and it is cleaned up")

console.log(slug + ": ok")
