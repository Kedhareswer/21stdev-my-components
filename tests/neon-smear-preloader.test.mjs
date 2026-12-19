// Install-safety, timeline and reference-identifier checks for neon-smear-preloader.
// Run: node tests/neon-smear-preloader.test.mjs

import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dir = new URL("../components/neon-smear-preloader/", import.meta.url)
const src = readFileSync(new URL("neon-smear-preloader.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")

// 1. The folder ships the component and its demos, nothing else
for (const f of readdirSync(dir).filter((f) => !f.startsWith("demo-scrub")))
  assert.match(f, /^(neon-smear-preloader\.tsx|demo(-[a-z]+)?\.tsx|README\.md)$/, `unexpected file ${f}`)

// 2. Install safety
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /Client [123]|Project 0[12]|data:image/, "no clients, projects or embedded art: the piece is just the counter")
assert.doesNotMatch(src, /@import/, "no @import")
const hosts = new Set((src.match(/https:\/\/[a-z0-9.-]+/gi) || []).map((u) => u.toLowerCase()))
for (const h of hosts) assert.equal(h, "https://fonts.googleapis.com", `unexpected host ${h}`)
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /className=["'`][^"'`]*\bh-full\b/, "no h-full")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes('role="progressbar"') && src.includes("aria-valuenow"), "reports progress to assistive tech")
assert.ok(src.includes('aria-hidden="true"'), "the art is hidden from assistive tech")
assert.ok(src.includes("onCompleteRef.current"), "calls onComplete through a ref")
assert.doesNotMatch(src, /console\.|sessionStorage|localStorage|getComputedStyle/, "no debug logging, storage or computed colours")
assert.doesNotMatch(src, /text-foreground|bg-foreground|bg-background/, "no host tokens: the palette is fixed on the root")
assert.match(src, /\.nsp-stage svg\{[^}]*max-width:none/, "svg overrides Preflight's max-width")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full anywhere")

// 3. Scoped CSS
const css = src.match(/const NSP_CSS = `([\s\S]*?)`/)?.[1]
assert.ok(css, "NSP_CSS present")
assert.doesNotMatch(css, /\$\{|`/, "no interpolation in the CSS string")
for (const m of css.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/gm)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((x) => x.trim().startsWith(".nsp-")), `unscoped selector: ${sel}`)
}

// 4. Demos: the component alone, looping, at a px height
for (const [name, d, h] of [["demo", demo, "720px"], ["demo-compact", compact, "420px"]]) {
  assert.ok(d.includes(`<NeonSmearPreloader loop height="${h}" />`), `${name} renders the component looping at ${h}`)
  assert.doesNotMatch(d, /<div|<main|<button/, `${name} ships nothing but the component`)
  assert.ok(d.includes('from "@/components/ui/neon-smear-preloader"'), `${name} imports the installed path`)
}

// 5. No reference identifiers, no slop defaults
for (const bad of [/weeknd/i, /rockstar/i, /\bliar\b/i, /pinterest/i, /instrument serif/i, /sparkle|✦/i])
  assert.doesNotMatch(src, bad, `reference identifier or slop default in source: ${bad}`)

// 6. Timeline, lifted out and run
const region = src.match(/\/\/ #region timeline([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = region[1].replace(/: number/g, "")
const { BEATS, frameAt } = new Function(`${js}; return { BEATS, frameAt }`)()
assert.equal(frameAt(0).pct, 0, "counter starts at 000")
assert.equal(frameAt(BEATS.hold - 0.01).pct, 100, "counter reads 100 through the hold")
let prev = -1
for (let s = 0; s <= BEATS.hold; s += 0.01) {
  const p = frameAt(s).pct
  assert.ok(p >= prev, `counter never runs backwards (s=${s.toFixed(2)})`)
  prev = p
}
assert.equal(frameAt(BEATS.focusStart).focus, 0, "the light is fully smeared before the focus pull")
assert.equal(frameAt(BEATS.focusEnd).focus, 1, "the focus pull completes")
assert.ok(frameAt(BEATS.focusEnd).pct >= 98, "the focus lands as the counter reaches 100")
assert.ok(frameAt(0).num === 0 && frameAt(BEATS.total).num < 0.01, "starts and ends on empty fog so the loop restarts clean")
assert.ok(frameAt(BEATS.hold - 0.01).num === 1, "the number is fully lit through the hold")
assert.ok(frameAt(5.02).flick > 0.5, "the tube flickers as it strikes")
assert.ok(frameAt(3).flick === 0 && frameAt(5.6).flick === 0, "no flicker while smeared or while held")

console.log("neon-smear-preloader: all checks passed")
