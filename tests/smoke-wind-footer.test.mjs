// Runnable check for components/smoke-wind-footer: pure helpers plus the
// install-safety rules. Run: node tests/smoke-wind-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const src = readFileSync(new URL("../components/smoke-wind-footer/smoke-wind-footer.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n")
const a = src.indexOf("// #region smoke")
const b = src.indexOf("// #endregion")
assert.ok(a > -1 && b > a, "region markers missing")
const T = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(a, b))))

assert.equal(T.WORD, "KEDHAR")
assert.equal(T.clamp(9, 0, 1), 1)
assert.equal(T.damp(0, 10, 0.016, 0), 10)
assert.ok(T.damp(0, 10, 0.016, 0.5) > 0 && T.damp(0, 10, 0.016, 0.5) < 1)
assert.ok(Math.abs(T.damp(0, 10, 5, 0.5) - T.damp(0, 10, 0.1, 0.5)) < 1e-9, "dt clamped")
assert.ok(T.isEmail("a@b.co") && !T.isEmail("a@b") && !T.isEmail("") && !T.isEmail("a b@c.de"))
assert.equal(T.stageHeight(390), 220)
assert.equal(T.stageHeight(1440), 403)

// velocity bytes: zero stays zero, sign and size survive, the range saturates
for (const b of [127, 128]) assert.ok(T.decVel(b) === 0, "dead zone")
assert.equal(T.decVel(T.encVel(0)), 0)
for (const w of [0.3, -0.3, 1.2, -1.9]) assert.ok(Math.abs(T.decVel(T.encVel(w)) - w) < T.VMAX / 127, "round trip " + w)
assert.ok(Math.abs(T.decVel(T.encVel(99)) - T.VMAX) < 1e-9 && T.encVel(99) <= 255 && T.encVel(-99) >= 0)
// the simulation grid keeps the stage aspect and stays small
const g = T.simSize(1920, 538)
assert.ok(g.w <= 960 && Math.abs(g.w / g.h - 1920 / 538) < 0.02)
assert.deepEqual(T.simSize(390, 220), { w: 390, h: 220 })
const L = T.wordLayout(1000, 400, 450)
assert.ok(Math.abs(L.fs * 4.5 - 840) < 1e-6, "word is 84% of the width")
assert.ok(L.base < 400 && L.base > 200, "baseline inside the stage, head room above")

// install safety
assert.ok(!/h-full|height:\s*"?100%/.test(src), "no h-full / 100% height on the root")
assert.ok(/height\?: number \| string/.test(src) && /minHeight: height/.test(src), "explicit height prop")
assert.ok(/maxWidth: "none"/.test(src), "media max-width none")
assert.ok(/prefers-reduced-motion/.test(src), "reduced motion honoured")
assert.ok(!/@import|<img|https?:\/\/(?!www\.w3\.org)/.test(src), "nothing fetched")
assert.ok(!/(^|[,{\s])(body|:root)\s*\{/.test(src), "no global resets")
assert.ok(!/(text|bg|border)-(foreground|background)/.test(src), "no host-inherited colours")
assert.ok(!/\$\{/.test(src.slice(src.indexOf("const CSS"))), "no interpolation in CSS")
assert.ok(!/Framer|pinterest|designpanoply/i.test(src), "no reference identifiers")
assert.ok(/aria-invalid/.test(src) && /aria-describedby/.test(src), "validated field")
assert.ok(/pointermove/.test(src) && /force/.test(src), "the pointer blows the smoke")
assert.ok(!/facet|shard/i.test(src), "the letters are smoke, not shards")
assert.ok(/useRef\(null as /.test(src) && !/useRef<HTML/.test(src), "refs written for the 21st tokenizer")
console.log("smoke-wind-footer: ok")
