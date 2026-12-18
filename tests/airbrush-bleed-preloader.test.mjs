// Install-safety, timeline and reference-identifier checks for airbrush-bleed-preloader.
// Run: node tests/airbrush-bleed-preloader.test.mjs

import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dir = new URL("../components/airbrush-bleed-preloader/", import.meta.url)
const src = readFileSync(new URL("airbrush-bleed-preloader.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")

// ---- 1. The folder ships the component and its demos, nothing else ----------
const files = readdirSync(dir).filter((f) => !f.startsWith("demo-scrub"))
for (const f of files) assert.match(f, /^(airbrush-bleed-preloader\.tsx|demo(-[a-z]+)?\.tsx|README\.md)$/, `unexpected file ${f}`)

// ---- 2. Install safety --------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /@import/, "no @import: the faces load through a <link>")
const hosts = new Set((src.match(/https:\/\/[a-z0-9.-]+/gi) || []).map((u) => u.toLowerCase()))
for (const h of hosts) assert.equal(h, "https://fonts.googleapis.com", `unexpected host ${h}`)
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /className=["'`][^"'`]*\bh-full\b/, "no h-full")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes('role="progressbar"'), "reports progress to assistive tech")
assert.ok(src.includes("aria-valuenow={pct}"), "progressbar carries its value")
assert.ok(src.includes('aria-hidden="true"'), "the canvas is hidden from assistive tech")
assert.ok(src.includes("onCompleteRef.current"), "calls onComplete through a ref")
assert.doesNotMatch(src, /\}, \[[^\]]*\bonComplete\b[^\]]*\]\)/, "effects must not depend on onComplete identity")
assert.doesNotMatch(src, /console\./, "no debug logging ships")
assert.doesNotMatch(src, /__abp|window as any/, "no debug hooks ship")
assert.doesNotMatch(src, /sessionStorage|localStorage/, "never gated on storage: it plays on every load")
assert.doesNotMatch(src, /ctx\.filter|\.filter = /, "no canvas filters (not every browser has them)")
assert.ok(src.includes("Math.min(window.devicePixelRatio || 1, 2)"), "device pixel ratio is capped")
assert.match(src, /Math\.min\(Math\.max\(\(now - last\) \/ 1000, 0\), 0\.05\)/, "frame dt is clamped to [0, 0.05]")
assert.ok(src.includes("document.fonts"), "waits for the lettering face before drawing the mask")
assert.ok(src.includes('"loadingdone"'), "refits when a face finishes loading")
assert.ok(/getContext\("2d"\)/.test(src), "has a 2D fallback when WebGL2 is missing")

// Colours are fixed on the root, never inherited from the host page.
assert.match(src, /style=\{\{ height, background: colors\.paper, color: colors\.text/, "palette is set on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|bg-background|getComputedStyle/, "no host tokens or computed colours")

// ---- 3. Scoped CSS ------------------------------------------------------------
const cssMatch = src.match(/const ABP_CSS = `([\s\S]*?)`/)
assert.ok(cssMatch, "ABP_CSS block is present")
const css = cssMatch[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
assert.doesNotMatch(css, /^\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.match(css, /\.abp-root canvas \{[^}]*max-width: none/, "canvas overrides Preflight's max-width")
assert.match(css, /\.abp-root \{[^}]*width: 100%/, "root has a definite width")
for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}]+?)\s*\{/g)) {
  const sel = match[1].trim()
  if (sel.startsWith("@") || /^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(/,(?![^(]*\))/).every((s) => s.trim().startsWith(".abp-")), `unscoped selector: ${sel}`)
}

// ---- 4. Demos: the component alone, looping, at a px height ----------------
for (const [name, d, h] of [["demo", demo, "720px"], ["demo-compact", compact, "420px"]]) {
  assert.ok(d.includes(`<AirbrushBleedPreloader loop height="${h}" />`), `${name} renders the component looping at ${h}`)
  assert.doesNotMatch(d, /<div|<main|<select|<input|<button/, `${name} ships nothing but the component`)
  assert.ok(d.includes('from "@/components/ui/airbrush-bleed-preloader"'), `${name} imports the installed path`)
}

// ---- 5. No reference identifiers ----------------------------------------------
for (const bad of [/demons/i, /speak loud/i, /all these/i, /pisa/i, /romain/i, /typographic-lettering/i, /pinterest/i, /instrument serif/i]) {
  assert.doesNotMatch(src, bad, `reference identifier or slop default in source: ${bad}`)
}

// ---- 6. Timeline: lifted out of the component and run -------------------------
const region = src.match(/\/\/ #region timeline([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = region[1].replace(/export /g, "").replace(/: number/g, "").replace(/\(v\)/g, "(v)")
const T = new Function(`${js}; return { BEATS, sprayFront, sprayReaches, countAt, stageAt, soakAt }`)()
const { BEATS, sprayFront, sprayReaches, countAt, stageAt, soakAt } = T

assert.equal(countAt(0), 0, "counter starts at 000")
assert.equal(countAt(BEATS.countEnd), 100, "counter reaches 100 when the drips have run")
let prev = -1
for (let t = 0; t <= BEATS.total; t += 0.01) {
  const c = countAt(t)
  assert.ok(c >= prev, `counter never runs backwards (t=${t.toFixed(2)})`)
  prev = c
}
assert.ok(sprayFront(BEATS.start) < 0 && sprayFront(BEATS.sprayEnd) > 1, "the spray crosses the whole word")
for (const u of [0, 0.25, 0.5, 0.75, 1]) {
  const t = sprayReaches(u)
  assert.ok(Math.abs(sprayFront(t) - u) < 1e-6, `sprayReaches inverts sprayFront at u=${u}`)
}
assert.deepEqual([0.5, 2.0, 3.5, 4.6].map(stageAt), [0, 1, 2, 3], "status lines step through rim, mist, drips, dry")
assert.equal(soakAt(BEATS.hold), 0, "nothing soaks during the hold")
assert.equal(soakAt(BEATS.soakEnd), 1, "the ink has fully soaked back before the loop restarts")
assert.ok(BEATS.total - BEATS.soakEnd >= 0.3, "a beat of bare paper before the next spray")

console.log("airbrush-bleed-preloader: all checks passed")
