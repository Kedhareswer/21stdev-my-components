// Install-safety, timeline and reference-identifier checks for gilt-rune-preloader.
// Run: node tests/gilt-rune-preloader.test.mjs

import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dir = new URL("../components/gilt-rune-preloader/", import.meta.url)
const src = readFileSync(new URL("gilt-rune-preloader.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. The folder ships the component and its demos, nothing else ----------
for (const f of readdirSync(dir)) assert.match(f, /^(gilt-rune-preloader\.tsx|demo(-[a-z]+)?\.tsx|README\.md)$/, `unexpected file ${f}`)
assert.ok(tsconfig.includes('"@/components/ui/gilt-rune-preloader": ["./components/gilt-rune-preloader/gilt-rune-preloader.tsx"]'), "tsconfig paths line present")

// ---- 2. Install safety --------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /@import/, "no @import")
assert.equal((src.match(/https?:\/\//g) || []).length, 0, "no network hosts at all")
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /className=["'`][^"'`]*\bh-full\b/, "no h-full")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes('role="progressbar"'), "reports progress to assistive tech")
assert.ok(src.includes("aria-valuenow"), "progressbar carries its value")
assert.ok(src.includes('aria-hidden="true"'), "canvases are hidden from assistive tech")
assert.ok(src.includes("onCompleteRef.current"), "calls onComplete through a ref")
assert.doesNotMatch(src, /\}, \[[^\]]*\bonComplete\b[^\]]*\]\)/, "effects must not depend on onComplete identity")
assert.doesNotMatch(src, /console\.|debugger/, "no debug logging ships")
assert.doesNotMatch(src, /sessionStorage|localStorage/, "never gated on storage: it plays on every load")
assert.doesNotMatch(src, /ctx\.filter|\.filter = |feTurbulence|feDisplacement/, "no canvas or SVG filters")
assert.ok(src.includes("Math.min(window.devicePixelRatio || 1, 2)"), "device pixel ratio is capped")
assert.match(src, /Math\.min\(Math\.max\(\(now - last\) \/ 1000, 0\), 0\.05\)/, "frame dt is clamped to [0, 0.05]")
assert.ok(src.includes("performance.now()"), "time is read from performance.now")
assert.match(src, /useRef\(null as HTMLDivElement \| null\)/, "refs avoid the CLI tokenizer trap")
assert.ok(/getContext\("2d"\)/.test(src) && src.includes('getContext("webgl"'), "WebGL ink with a 2D fallback")

// Colours are fixed on the component, never inherited from the host page.
assert.match(src, /style=\{\{ height, background: "#070607", color: COUNT_COLOR \}\}/, "palette is set on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|bg-background|getComputedStyle|var\(--color/, "no host tokens or computed colours")

// ---- 3. Scoped CSS ------------------------------------------------------------
const cssMatch = src.match(/const GRP_CSS = `([\s\S]*?)`/)
assert.ok(cssMatch, "GRP_CSS block is present")
const css = cssMatch[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
assert.doesNotMatch(css, /^\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.match(css, /\.grp-root canvas \{[^}]*max-width: none/, "canvas overrides Preflight's max-width")
assert.match(css, /\.grp-root \{[^}]*width: 100%/, "root has a definite width")
assert.match(css, /\.grp-root, \.grp-root \*/, "box-sizing is set on the root itself")
for (const match of css.matchAll(/(?<=^|[{}])\s*([^{}]+?)\s*\{/g)) {
  const sel = match[1].trim()
  assert.ok(sel.split(/,(?![^(]*\))/).every((s) => s.trim().startsWith(".grp-")), `unscoped selector: ${sel}`)
}

// ---- 4. Demos: the component alone, looping, at a px height ----------------
for (const [name, d, h] of [["demo", demo, "720px"], ["demo-compact", compact, "420px"]]) {
  assert.ok(d.includes(`<GiltRunePreloader loop height="${h}" />`), `${name} renders the component looping at ${h}`)
  assert.doesNotMatch(d, /<div|<main|<select|<input|<button/, `${name} ships nothing but the component`)
  assert.ok(d.includes('from "@/components/ui/gilt-rune-preloader"'), `${name} imports the installed path`)
}

// ---- 5. No reference identifiers ----------------------------------------------
for (const bad of [/eurydice/i, /the end/i, /pinterest/i, /anastasia/i, /shevchenko/i, /samana/i, /instrument serif/i, /framer/i]) {
  assert.doesNotMatch(src + demo + compact, bad, `reference identifier or slop default: ${bad}`)
}

// ---- 6. Timeline: lifted out of the component and run -------------------------
const region = src.match(/\/\/ #region timeline([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = region[1].replace(/: number\[\]/g, "").replace(/: number/g, "")
const { BEATS, inkAt, rulesAt, writeAt, countAt, eraseAt, counterAt, buildSchedule, strokeAt, eraseFrac } = new Function(
  `${js}; return { BEATS, inkAt, rulesAt, writeAt, countAt, eraseAt, counterAt, buildSchedule, strokeAt, eraseFrac }`,
)()

assert.equal(countAt(0), 0, "counter starts at 000")
assert.equal(countAt(BEATS.writeEnd), 100, "counter reaches 100 as the last stroke lands")
let prev = -1
for (let t = 0; t <= BEATS.total; t += 0.01) {
  const c = countAt(t)
  assert.ok(c >= prev, `counter never goes backwards (t=${t.toFixed(2)})`)
  prev = c
}
assert.equal(inkAt(0), 0, "the cycle starts from bare black")
assert.ok(inkAt(BEATS.total) < 1e-9, "and ends on it, so the loop seam is invisible")
assert.equal(rulesAt(0), 0, "no rules at the start")
assert.equal(rulesAt(BEATS.total), 0, "no rules at the end")
assert.ok(rulesAt(BEATS.writeStart) > 0.999, "the crosshair is fully drawn before the lettering starts")
assert.ok(BEATS.rulesEnd <= BEATS.writeStart, "rules finish before the spark starts")
assert.equal(eraseAt(BEATS.writeEnd), 0, "nothing erases while writing")
assert.ok(BEATS.holdEnd - BEATS.writeEnd >= 1, "the finished word is held at least a second")
assert.ok(counterAt(BEATS.total) < 1e-9 && counterAt(BEATS.holdEnd) === 1 && counterAt(BEATS.eraseEnd) < 0.1, "the counter stays through the hold and is gone by the end of the erase")

const lens = [2.4, 1.1, 0.9, 2.2, 1.3, 0.8, 1.4, 1.8, 1.7, 1.2, 0.9]
const marks = buildSchedule(lens)
assert.equal(marks.length, lens.length)
assert.equal(marks[0][0], 0)
assert.ok(Math.abs(marks[marks.length - 1][1] - 1) < 1e-9, "the schedule ends at exactly 1")
for (let i = 1; i < marks.length; i++) assert.ok(Math.abs(marks[i][0] - marks[i - 1][1]) < 1e-9, "strokes follow each other with no gap or overlap")
assert.equal(strokeAt(1, 0.5, 0.9), 1)
assert.equal(strokeAt(0, 0.5, 0.9), 0)
for (let i = 0; i < 11; i++) assert.equal(eraseFrac(1, i, 11), 1, `stroke ${i} is fully erased before the erase ends`)
assert.ok(eraseFrac(0, 5, 11) === 0, "erase starts clean")
assert.ok(eraseFrac(0.2, 10, 11) > eraseFrac(0.2, 0, 11), "the last stroke written goes first")
assert.ok(BEATS.eraseEnd <= BEATS.inkOutStart + 0.5, "the ink drains while the last strokes go")

console.log("gilt-rune-preloader: ok")
