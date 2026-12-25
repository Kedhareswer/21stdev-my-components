// Runnable check for components/sticky-reveal-footer: the reveal maths plus
// the install-safety rules. Run: node tests/sticky-reveal-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/sticky-reveal-footer/", import.meta.url)
const src = readFileSync(new URL("sticky-reveal-footer.tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8").replace(/\r\n/g, "\n")
const a = src.indexOf("// #region reveal")
const b = src.indexOf("// #endregion")
assert.ok(a > -1 && b > a, "region markers missing")
const T = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(a, b))))

// the name and its layout
assert.equal(T.WORD, "KEDHAR")
assert.equal(T.GLYPHS.map((g) => g.ch).join(""), T.WORD)
const L = T.layout()
assert.equal(L.xs[0], 0)
assert.equal(L.closed, T.GLYPHS[0].w + T.GAP, "closed, the chevron sits one gap after the K")
assert.ok(Math.abs(L.total - (L.open + T.CHEVRON.w)) < 1e-9)
for (let i = 1; i < L.xs.length; i++) assert.equal(L.xs[i] - L.xs[i - 1], T.GLYPHS[i - 1].w + T.GAP, "even gaps")
const ratio = L.total / 100
assert.ok(ratio > 5.6 && ratio < 6.8, "word about six times as wide as tall: " + ratio)
assert.equal(T.STEM, 15)

// monogram first, then the name opens with the scroll, and closes again
assert.equal(T.openAmount(0), 0)
assert.equal(T.openAmount(T.OPEN_FROM), 0)
assert.equal(T.openAmount(T.OPEN_TO), 1)
assert.equal(T.openAmount(1), 1)
let prev = 0
for (let r = 0; r <= 1.0001; r += 0.02) {
  const o = T.openAmount(r)
  assert.ok(o >= prev - 1e-12 && o >= 0 && o <= 1, "monotonic")
  prev = o
}
assert.equal(T.chevronX(0), L.closed)
assert.equal(T.chevronX(1), L.open)
assert.ok(T.wipeWidth(0) > T.GLYPHS[0].w && T.wipeWidth(0) < L.xs[1], "closed: K whole, E hidden")
assert.ok(T.wipeWidth(1) > L.xs[5] + T.GLYPHS[5].w, "open: R whole")
assert.ok(T.wipeWidth(0.5) < T.chevronX(0.5), "letters end behind the chevron")

// easing helpers
assert.equal(T.clamp(9, 0, 1), 1)
assert.equal(T.clamp(-9, 0, 1), 0)
assert.equal(T.damp(0, 10, 0.016, 0), 0)
assert.ok(T.damp(0, 10, 0.016, 11) > 0 && T.damp(0, 10, 0.016, 11) < 10)
assert.ok(Math.abs(T.damp(0, 10, 5, 11) - T.damp(0, 10, 0.1, 11)) < 1e-9, "dt clamped")
assert.ok(T.isEmail("a@b.co") && !T.isEmail("a@b") && !T.isEmail("") && !T.isEmail("a b@c.de"))

// install safety
assert.ok(!/h-full|height:\s*"?100%|min-height:\s*100%/.test(src), "no percentage heights on the root")
assert.ok(/revealHeight\?: number \| string/.test(src), "panel height is a prop with a definite default")
assert.ok(/maxWidth: "none"/.test(src) && /max-width:none/.test(src), "media max-width none")
assert.ok(/prefers-reduced-motion/.test(src) && /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/.test(src), "reduced motion honoured")
assert.ok(!/@import|<img|https?:\/\/(?!www\.w3\.org)/.test(src), "nothing fetched")
assert.ok(!/(^|[,{\s"])(body|:root|html)\s*\{/.test(src), "no global resets")
assert.ok(!/"\*\s*\{|[^-\w.]\*\s*\{/.test(src.slice(src.indexOf("const CSS"), src.indexOf("const LAMBDA")).replace(/\.wr-root \*/g, "")), "no bare * rule")
assert.ok(!/(text|bg|border)-(foreground|background|primary|muted)/.test(src) && !/var\(--color-/.test(src), "no host-inherited colours")
const css = src.slice(src.indexOf("const CSS"), src.indexOf("const LAMBDA"))
assert.ok(!/`|\$\{/.test(css), "no backticks or interpolation in CSS")
assert.ok(/--wr-bone:#efefe8/.test(css) && /--wr-lav:#bea5ff/.test(css), "fixed palette on the root")
assert.ok(/\.wr-base\{position:sticky;bottom:0;z-index:1/.test(css) && /\.wr-top\{position:relative;z-index:2/.test(css), "the lower panel waits under the upper one")
assert.equal((css.match(/container-type/g) || []).length, 1, "one container only")
assert.ok(/useRef\(null as /.test(src) && !/useRef<HTML/.test(src), "refs written for the 21st tokenizer")
assert.ok(/IntersectionObserver/.test(src) && /cancelAnimationFrame/.test(src), "the loop only runs on screen and is cleaned up")
assert.ok(/aria-invalid/.test(src) && /aria-describedby/.test(src) && /role="status"/.test(src), "validated field")
assert.ok(/role="img"/.test(src) && /aria-label="Kedhar"/.test(src), "wordmark is named")
assert.equal((src.match(/className="wr-submit"/g) || []).length, 1, "one filled button")

// copy: about Kedhareswer and placeholders
for (const s of ["Client 1", "Client 2", "Client 3", "Project 01", "Kedhareswer Naidu", "kedhareswer.12110626@gmail.com"]) assert.ok(src.includes(s), s)
for (const f of [src, demo, readFileSync(new URL("README.md", dir), "utf8")])
  assert.ok(!/made in |template by|designed by/i.test(f), "no third-party credits")

// demo: the installer's import path, a definite frame height, no svh-only height
assert.ok(/from "@\/components\/ui\/sticky-reveal-footer"/.test(demo))
assert.ok(/height: "min\(100svh, 720px\)"/.test(demo), "demo frame fits 21st's preview")
assert.ok(/prefers-reduced-motion/.test(demo), "demo intro respects reduced motion")
console.log("sticky-reveal-footer: ok")
