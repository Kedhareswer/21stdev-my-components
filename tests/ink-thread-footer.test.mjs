// Runnable check for components/ink-thread-footer: pure helpers plus the
// install-safety rules. Run: node tests/ink-thread-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const src = readFileSync(new URL("../components/ink-thread-footer/ink-thread-footer.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n")
const a = src.indexOf("// #region thread")
const b = src.indexOf("// #endregion")
assert.ok(a > -1 && b > a, "region markers missing")
const T = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(a, b))))

assert.equal(T.clamp(9, 0, 1), 1)
assert.ok(T.isEmail("a@b.co") && !T.isEmail("a@b") && !T.isEmail("") && !T.isEmail("a b@c.de"))
assert.equal(T.stageHeight(390), 230)
assert.equal(T.stageHeight(1440), 518)
assert.equal(T.stageHeight(3000), 520)
assert.ok(T.wordShare(390) > T.wordShare(1440) && T.wordShare(1440) >= 0.6, "word spans most of the width")
assert.equal(T.gather(0), 0)
assert.equal(T.gather(10), 1)
assert.ok(T.gather(1.5) > 0 && T.gather(1.5) < 1)
assert.ok(Number.isFinite(T.flowAngle(10, 20, 3)))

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
assert.ok(/useRef\(null as /.test(src) && !/useRef<HTML/.test(src), "refs written for the 21st tokenizer")
console.log("ink-thread-footer: ok")
