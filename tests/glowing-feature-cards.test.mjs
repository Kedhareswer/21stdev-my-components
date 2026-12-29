import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const read = (p) => readFileSync(new URL("../components/glowing-feature-cards/" + p, import.meta.url), "utf8")
const src = read("glowing-feature-cards.tsx")
const css = src.match(/const CSS = `([\s\S]*?)`/)[1]

const region = src.split("// #region logic")[1].split("// #endregion")[0]
const { ease, glide, spring, pair, tracks, FORMS } = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(region) + "\nexport { ease, glide, spring, pair, tracks, FORMS }"))

test("installs on its own: no assets, no packages, no network", () => {
  assert.deepEqual([...new Set([...src.matchAll(/from "([^"]+)"/g)].map((m) => m[1]))], ["react"])
  assert.doesNotMatch(src, /https?:\/\//)
  for (const f of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/glowing-feature-cards/" + f, import.meta.url)), f)
  assert.match(read("demo.tsx"), /@\/components\/ui\/glowing-feature-cards/)
})

test("root has a definite height and scoped styles", () => {
  assert.match(src, /height = "100svh"/)
  assert.doesNotMatch(src, /className="[^"]*\bh-full\b/)
  assert.doesNotMatch(css, /@import|(^|\})\s*(\*|body|html|:root)\s*[{,]|\$\{/)
  for (const [, sel] of css.matchAll(/(?:^|[{}])\s*(\.[\w-]+)[^{}]*\{/g)) assert.match(sel, /^\.gfc-/)
})

test("source stays friendly to the 21st build", () => {
  assert.doesNotMatch(src, /useRef<|useState<|ReturnType<|Record</)
})

// A reserved word breaks the shader, and the SVG fallback then hides the mistake.
test("shaders name nothing after a reserved GLSL word", () => {
  assert.doesNotMatch(src, /\b(?:float|vec[234]|mat[234]|int)\s+(?:cast|input|output|half|fixed|filter|sample|active|common|partition|noise|image|texture)\s*[(=;,]/)
})

test("works by touch, by keyboard, without motion and without WebGL", () => {
  for (const k of ["ArrowRight", "ArrowLeft", "Escape", "aria-expanded", "prefers-reduced-motion", "webglcontextlost", "touch-action:pan-y"]) assert.ok(src.includes(k), k)
  assert.match(src, /flat && <FlatDrawing/)
})

test("easing starts and ends exactly", () => {
  for (const f of [ease, glide]) { assert.equal(f(-1), 0); assert.equal(f(0), 0); assert.equal(f(1), 1); assert.equal(f(2), 1) }
})

test("each change starts from the shape the last one ended on", () => {
  assert.equal(new Set(FORMS.flat()).size, 12)
  FORMS.forEach((own, kind) => {
    const seen = new Set()
    for (let run = 0; run < 6; run++) {
      const [from, to] = pair(kind, run)
      assert.notEqual(from, to)
      assert.equal(to, pair(kind, run + 1)[0])
      seen.add(to)
    }
    assert.deepEqual([...seen].sort((a, b) => a - b), own)
  })
  const shader = src.split("F form(")[1].split("void main")[0]
  for (let n = 0; n < 11; n++) assert.ok(shader.includes(`n==${n})`), "shape " + n)
})

test("the open card takes the room, and the grid keeps its number of tracks", () => {
  for (const [n, cols] of [[1, 1], [3, 3], [4, 4], [4, 2], [8, 4], [5, 2]]) for (let open = -1; open < n; open++) {
    const [c, r] = tracks(n, cols, open).map((t) => t.split(" ").map(parseFloat))
    assert.equal(c.length, cols)
    assert.equal(r.length, Math.ceil(n / cols))
    if (open < 0) assert.ok([...c, ...r].every((v) => v === 1))
    else { assert.equal(c.indexOf(Math.max(...c)), open % cols); assert.equal(r.indexOf(Math.max(...r)), Math.floor(open / cols)) }
  }
})

test("a stirred drawing always settles, whatever the frame rate", () => {
  for (const dt of [1 / 144, 1 / 60, 0.05]) {
    let x = 0, v = 9, t = 0
    while ((Math.abs(x) > 0.004 || Math.abs(v) > 0.004) && t < 9) { [x, v] = spring(x, v, dt); t += dt }
    assert.ok(t < 4, [dt, t].join())
  }
})
