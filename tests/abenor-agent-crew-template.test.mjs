// Runnable check for components/abenor-agent-crew-template: the crew data and the turntable maths, plus the
// install-safety rules. Run: node tests/abenor-agent-crew-template.test.mjs
//
// What breaks silently here: a CSS rule that leaks out of .ab-root, a percentage height, an import 21st can't
// resolve, a ring position that skips an agent, a body sculpt that leaves an agent floating, a debug handle left
// on window, or copy that names the reference boards.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "abenor-agent-crew-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "three", "three/examples/jsm/environments/RoomEnvironment.js"], "react and three only")
assert.ok(pkg.dependencies.three, "three is a declared dependency")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit: " + statSync(file).size)
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")
assert.match(demo, /from "@\/components\/ui\/abenor-agent-crew-template"/, "demo imports the installed path")
assert.match(src, /height = "calc\(100svh - 64px\)"/, "the stage height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /__abdbg|console\.log|debugger/, "no debug handles left in")
const urls = [...new Set([...(src + demo).matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]))]
assert.deepEqual(urls, ["https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..100,600..900&family=Inter:wght@400;500;600&family=Newsreader:opsz,wght@6..72,300;6..72,400;6..72,500&display=swap"], "the only URL is the optional font sheet: every character is built in code")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime")
assert.match(src, /data-theme="light"/, "the page is light only")
for (const bad of [/oiioii/i, /zcool/i, /kedhareswer/i, /mallow/i, /artistic director/i]) assert.doesNotMatch(src + readme, bad, "no reference or other-template identifiers: " + bad)
assert.match(src, /email = "hello@abenor\.ai"/, "Abenor's address is the default")

// ---- styles ---------------------------------------------------------------
const cssAt = src.indexOf("const CSS =")
assert.ok(cssAt > 0, "one CSS string")
const css = src.slice(cssAt)
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /\.ab-root\{width:100%\}/, "the root claims the full width: 21st centres demos in a flex box")
const body = JSON.parse("[" + css.replace(/^const CSS =\n/, "").replace(/ \+\n/g, ",").trim() + "]").join("")
let rules = 0
const walk = (block) => {
  let i = 0
  while (i < block.length) {
    const j = block.indexOf("{", i)
    if (j < 0) break
    const sel = block.slice(i, j).trim()
    if (sel.startsWith("@media") || sel.startsWith("@supports") || sel.startsWith("@keyframes")) {
      let depth = 1
      let k = j + 1
      while (depth) {
        if (block[k] === "{") depth++
        else if (block[k] === "}") depth--
        k++
      }
      if (!sel.startsWith("@keyframes")) walk(block.slice(j + 1, k - 1))
      i = k
      continue
    }
    const k = block.indexOf("}", j)
    rules++
    for (const one of sel.split(/,(?![^(]*\))/)) assert.match(one.trim(), /^\.ab-/, "unscoped selector: " + one)
    i = k + 1
  }
}
walk(body)
assert.ok(rules >= 200, "the scope check saw real rules, saw " + rules)

// ---- the crew region ------------------------------------------------------
const start = src.indexOf("// #region crew")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "region markers")
const names = ["STATES", "AGENTS", "detent", "ringDistance", "nextIndex", "sculpt", "POSE"]
const mod = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end)) + "\nexport { " + names.join(", ") + " }"))
const { STATES, AGENTS, detent, ringDistance, nextIndex, sculpt, POSE } = mod

assert.equal(AGENTS.length, 6, "six agents")
assert.deepEqual(STATES.map((s) => s.id), ["delighted", "pondering", "onit", "recharging", "snagged"], "five expression states, in order")
for (const a of AGENTS) {
  assert.equal(a.lines.length, STATES.length, a.name + " has a line for every state")
  assert.equal(a.runs.filter((r) => r.s === "run").length, 1, a.name + " is running exactly one job")
  assert.equal(a.subs.length, 3, a.name + " has three subagents")
  assert.ok(a.word === a.word.toUpperCase() && a.word.length <= 9, a.name + "'s ghost word fits the stage")
}
assert.equal(new Set(AGENTS.map((a) => a.shape)).size, 6, "every agent has its own silhouette")
for (const s of STATES) assert.ok(POSE[s.id], "a pose for " + s.id)

// the scroll detent holds on every agent and never runs backwards
for (let n = 0; n <= 6; n++) assert.equal(detent(n), n, "rests on agent " + n)
let prev = -1
for (let t = 0; t <= 6; t += 0.01) {
  const v = detent(t)
  assert.ok(v >= prev - 1e-9, "monotonic at " + t.toFixed(2))
  prev = v
}
assert.ok(Math.abs(detent(0.2) - 0) < 0.05 && Math.abs(detent(0.8) - 1) < 0.05, "dwells near whole agents")

// the ring wraps: distances stay within half a turn, and every agent comes to the front once a lap
for (let x = 0; x < 6; x += 0.25)
  for (let i = 0; i < 6; i++) {
    const d = ringDistance(i, x, 6)
    assert.ok(d >= -3 && d < 3, "distance in range")
  }
assert.deepEqual([0, 1, 2, 3, 4, 5].map((x) => [0, 1, 2, 3, 4, 5].find((i) => Math.abs(ringDistance(i, x, 6)) < 1e-9)), [0, 1, 2, 3, 4, 5], "each position fronts its own agent")
assert.equal(nextIndex(5, 6, 1), 0, "next wraps")
assert.equal(nextIndex(0, 6, -1), 5, "previous wraps")

// every sculpted body stands on a flat-ish base and stays within a sane box
for (const a of AGENTS) {
  let minY = 9
  let maxY = -9
  for (let k = 0; k < 2000; k++) {
    const u = Math.random() * 2 - 1
    const th = Math.random() * Math.PI * 2
    const r = Math.sqrt(1 - u * u)
    const [x, y, z] = sculpt(a.shape, r * Math.cos(th), u, r * Math.sin(th))
    assert.ok(Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z), a.shape + " is finite")
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  assert.ok(minY > -0.9 && minY < -0.75, a.shape + " has a flat base (" + minY.toFixed(3) + ")")
  assert.ok(maxY > 0.6 && maxY < 1.7, a.shape + " has a sane height (" + maxY.toFixed(3) + ")")
}

console.log("abenor-agent-crew-template: ok")
