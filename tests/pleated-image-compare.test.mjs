// Install-safety and paper checks for components/pleated-image-compare.
// Run: node tests/pleated-image-compare.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const at = (p) => new URL("../" + p, import.meta.url)
const slug = "pleated-image-compare"
const src = readFileSync(at(`components/${slug}/${slug}.tsx`), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(at(`components/${slug}/demo.tsx`), "utf8")
const css = src.slice(src.indexOf("const CSS ="), src.indexOf("\n\n", src.indexOf("const CSS =")))

assert.deepEqual(readdirSync(at(`components/${slug}/`)).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort())
assert.deepEqual([...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1]), ["react"])
assert.ok(readFileSync(at("tsconfig.json"), "utf8").includes(`"@/components/ui/${slug}"`))
assert.match(src, /^"use client"/)
assert.match(src, /height = "100svh"/)
assert.match(demo, /width: "100%"/, "the preview frame is a centred flex box")
assert.doesNotMatch(src + demo, /\bh-full\b|use(Ref|State|Memo)<|(ReturnType|Record)</)
assert.doesNotMatch(css, /`|\$\{|@import/)
for (const sel of css.matchAll(/["}]\.([a-z-]+)/g)) assert.match(sel[1], /^pic-/, "unscoped selector ." + sel[1])
assert.equal([...src.matchAll(/<img /g)].length, [...src.matchAll(/<img [^>]*maxWidth: "none"/g)].length)
assert.match(src, /prefers-reduced-motion: reduce/)
assert.match(src, /webglcontextlost/)
for (const a of ['role="slider"', "aria-label={label}", "aria-valuemin", "aria-valuemax", '"aria-valuenow"', '"aria-valuetext"']) assert.ok(src.includes(a), a)
const used = [...src.matchAll(/SITE \+ "([\w-]+)\/([\w-]+\.webp)"/g)]
assert.equal(used.length, 2)
for (const [, dir, f] of used) assert.ok(dir === slug && existsSync(at(`dev/public/${dir}/${f}`)), "image " + f)
assert.ok(existsSync(at(`media/${slug}/cover.png`)) && existsSync(at(`media/${slug}/thumb.webp`)), "cover and thumb")

// The paper itself, run without a browser.
const code = stripTypeScriptTypes(src.split("// #region paper")[1].split("// #endregion")[0])
const { makePaper, layPaper, turned, runPaper } = new Function(code + ";return {makePaper,layPaper,turned,runPaper}")()
const N = 26
const run = (p, seconds, fps = 60) => {
  for (let k = 0; k < seconds * fps; k++) if (runPaper(p, 1 / fps) <= 0.02 && p.mode === "rest") return k / fps
  return Infinity
}
const send = (from, to, fps) => {
  const p = makePaper(N)
  layPaper(p, from)
  p.way = to < from ? -1 : 1
  p.goal = to
  p.mode = "sent"
  const t = run(p, 5, fps)
  return { v: turned(p), t }
}
/** Pulls by `far` pleats over `secs`, then lets go. */
const pull = (from, far, secs, fps = 60) => {
  const p = makePaper(N)
  layPaper(p, from)
  p.way = 0
  p.mode = "held"
  const first = p.a[7 * N + 25]
  for (let k = 1; k <= secs * fps; k++) {
    p.goal = from + (far * k) / (secs * fps)
    runPaper(p, 1 / fps)
  }
  assert.ok(Math.abs(p.a[7 * N + 25] - first) < 0.2, "pleats far from the turn wait for it")
  p.mode = "free"
  const t = run(p, 6, fps)
  return { v: turned(p), t }
}

for (const lay of [0, N]) {
  const p = makePaper(N)
  layPaper(p, lay)
  assert.ok(Math.abs(turned(p) - lay) < 1e-4, "flat ends are exact")
}
assert.ok(Math.round((send(0, N).v / N) * 100) === 100 && Math.round((send(20, 0).v / N) * 100) === 0, "Home and End arrive")
for (const [a, b] of [[0, 14.5], [26, 13], [13, 14], [14, 13], [3, 23]]) {
  const r = send(a, b)
  assert.ok(Math.abs(r.v - b) < 0.8, `sent to ${b}, stopped at ${r.v}`)
  assert.ok(r.t < 3, "the sheet comes to rest and stops drawing")
}
const slow = pull(6, 6, 1.5)
const flick = pull(6, 6, 0.15)
assert.ok(slow.v > 8 && slow.v < 14 && slow.t < 4, "a slow pull stops half way: " + slow.v)
assert.ok(flick.v > slow.v + 2, "a flick carries on: " + flick.v)
assert.ok(Math.abs(send(0, 14.5, 60).v - send(0, 14.5, 144).v) < 0.15, "same rest at 60 and 144 Hz")
assert.ok(Math.abs(pull(6, 6, 1.5, 144).v - slow.v) < 0.4, "same pull at 60 and 144 Hz")
console.log(slug + ": ok")
