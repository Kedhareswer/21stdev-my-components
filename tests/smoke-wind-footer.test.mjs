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

// grids keep the stage aspect; velocity is coarse, smoke is fine but bounded
const g = T.grids(1920, 538)
assert.equal(g.vh, 128)
assert.ok(Math.abs(g.vw / g.vh - 1920 / 538) < 0.02 && Math.abs(g.dw / g.dh - 1920 / 538) < 0.02)
assert.ok(g.dh <= 420 && g.dh >= g.vh)
assert.ok(T.WIND_CAP > 0)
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
for (const pass of ["curl:", "vort:", "div:", "pres:", "grad:", "adv:"]) assert.ok(src.includes(pass), "fluid pass " + pass)
assert.ok(!/facet|shard/i.test(src), "the letters are smoke, not shards")
assert.ok(/useRef\(null as /.test(src) && !/useRef<HTML/.test(src), "refs written for the 21st tokenizer")

// layout: the word comes last, under the copyright row; one filled button only
const iLegal = src.indexOf('className="sm-legal"'), iStage = src.indexOf('className="sm-stage"')
assert.ok(iLegal > 0 && iStage > iLegal, "the smoke word sits at the very bottom")
assert.ok(/href=\{"mailto:" \+ email\}/.test(src), "the headline link writes to the address")
console.log("smoke-wind-footer: ok")
