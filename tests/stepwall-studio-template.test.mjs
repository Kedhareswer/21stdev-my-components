import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import ts from "typescript"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const slug = "stepwall-studio-template"
const read = (p) => readFileSync(join(root, p), "utf8")
const src = read(`components/${slug}/${slug}.tsx`)
const css = src.slice(src.indexOf("const CSS = `") + 13, src.lastIndexOf("`"))
const code = src.replace(css, "")

const region = src.slice(src.indexOf("// #region stepwall-logic"), src.indexOf("// #endregion"))
const js = ts.transpileModule(region + "\nexport { clamp, easeIO, easeO, damp, colAt, snapTo, shares }", { compilerOptions: { target: "ES2022", module: "ESNext" } }).outputText
const L = await import("data:text/javascript," + encodeURIComponent(js))

test("react is the only import", () => {
  const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
  assert.deepEqual(imports, ["react"])
})

test("installs safely: definite height, no percentage root, no global CSS", () => {
  assert.match(src, /height = "100svh"/)
  assert.doesNotMatch(src, /className=[^>]*\bh-full\b/)
  assert.doesNotMatch(css, /@import|`|\$\{/)
  assert.doesNotMatch(css, /^\s*(\*|body|html|:root)[\s,{:]/m)
  assert.match(css, /img, video, canvas, svg\) \{ display: block; max-width: none; \}/)
  for (const t of ["background", "foreground", "muted-foreground", "border", "primary"]) assert.ok(src.includes(`"--color-${t}"`), t)
  assert.doesNotMatch(src, /text-foreground|bg-foreground/)
})

test("every selector is scoped to the template", () => {
  const flat = css.replace(/@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "")
  for (const m of flat.matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)) for (const s of m[1].split(/,(?![^(]*\))/)) assert.match(s, /\.sw-|\[data-open\] > \.sw-|\[data-on\] > \.sw-/, s.trim())
})

test("the stylesheet's braces balance", () => {
  assert.equal(css.split("{").length, css.split("}").length)
})

test("reduced motion is honoured in CSS and in every animated section", () => {
  assert.match(css, /prefers-reduced-motion: reduce/)
  assert.ok((code.match(/reducedNow\(\)/g) || []).length >= 8)
})

test("the CLI tokenizer trap: no generic refs with a union", () => {
  assert.doesNotMatch(src, /useRef<[^>]*\|/)
  assert.doesNotMatch(src, /querySelectorAll</)
})

test("listeners, observers and the GL program are released", () => {
  assert.match(src, /gl\.deleteProgram/)
  assert.match(src, /io\.disconnect\(\)/)
  assert.ok((src.match(/ro\.disconnect\(\)/g) || []).length >= 5)
})

test("every local asset exists", () => {
  const files = [...src.matchAll(/MEDIA \+ "([^"]+)"/g)].map((m) => m[1])
  assert.ok(files.length >= 18)
  for (const f of new Set(files)) assert.ok(existsSync(join(root, "dev/public", slug, f)), f)
})

test("no invented figures or placeholder domains in the copy", () => {
  assert.doesNotMatch(code, /\d+%\s+(faster|more|less)|\b\d+\+ (clients|projects|teams)|lorem|example\.com/i)
})

test("demos use a pixel height and a full-width wrapper", () => {
  for (const f of ["demo.tsx", "demo-compact.tsx"]) {
    const d = read(`components/${slug}/${f}`)
    assert.match(d, /className="w-full"/)
    assert.match(d, /height="\d+px"/)
    assert.match(d, new RegExp(`@/components/ui/${slug}`))
  }
  assert.ok(read("tsconfig.json").includes(`"@/components/ui/${slug}"`))
})

test("columns share one progress: all start at 0 and all land on 1", () => {
  for (let o = 0; o < 7; o++) {
    assert.equal(L.colAt(0, o, 0.45), 0)
    assert.ok(Math.abs(L.colAt(1, o, 0.45) - 1) < 1e-9)
  }
  assert.ok(L.colAt(0.3, 0, 0.45) > L.colAt(0.3, 6, 0.45))
})

test("damping gives the same answer at 60 and 120 frames a second", () => {
  let a = 0
  let b = 0
  for (let i = 0; i < 60; i++) a = L.damp(a, 1, 0.24, 1 / 60)
  for (let i = 0; i < 120; i++) b = L.damp(b, 1, 0.24, 1 / 120)
  assert.ok(Math.abs(a - b) < 1e-9)
})

test("a slow drag settles on the nearest card and a throw moves one on", () => {
  const stops = [0, 960, 1920, 2400]
  assert.equal(L.snapTo(300, 0, stops), 0)
  assert.equal(L.snapTo(300, 1600, stops), 1)
  assert.equal(L.snapTo(960, -3200, stops), 0)
  assert.equal(L.snapTo(5000, 0, stops), 3)
})

test("branch shares add up, and an empty page does not divide by zero", () => {
  assert.equal(L.shares([1, 1, 2]).reduce((x, y) => x + y, 0), 1)
  assert.deepEqual(L.shares([0, 0]), [0, 0])
})

test("Back closes a project without touching the host's address, state or listeners", () => {
  assert.match(code, /const state = \{ \.\.\.window\.history\.state, \[CASE_KEY\]: id/)
  assert.match(code, /history\.pushState\(state, ""\)/)
  assert.match(code, /history\.replaceState\(state, ""\)/)
  assert.doesNotMatch(code, /location\.(hash|href|assign|replace)/)
  for (const e of ["popstate", "pagehide"]) {
    assert.ok(code.includes(`window.addEventListener("${e}"`) && code.includes(`window.removeEventListener("${e}"`), e)
  }
})
