// Install-safety, choreography and camera checks for inkwell-scroll-comic.
// Run: node tests/inkwell-scroll-comic.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/inkwell-scroll-comic/", import.meta.url)
const src = readFileSync(new URL("inkwell-scroll-comic.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))].sort()
assert.deepEqual(urls, [
  "https://fonts.googleapis.com/css2?family=IM+Fell+English:ital@0;1&family=Special+Elite&display=swap",
  "https://kedhar-components.pages.dev/inkwell-scroll-comic/",
], "only the fonts and the image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.isc-root \{[^}]*width: 100%/, "the root fills its host")
assert.match(src, /\.isc-img \{[^}]*max-width: none/, "images override Preflight's max-width")
assert.equal((src.match(/<img /g) || []).length, (src.match(/maxWidth: "none"/g) || []).length, "every img sets maxWidth none inline")
assert.ok(src.includes("background: PAPER,") && src.includes('["--isc-ink" as string]: INK'), "fixed palette on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("data-audit-noscroll"), "scrolls inside itself, never the host")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()") && src.includes('removeEventListener("scroll"'), "loop, observer and listener torn down")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")
assert.doesNotMatch(src, /scale\(/, "nothing is enlarged with a transform: the camera lays images out at size")

const css = src.match(/const ISC_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".isc-")), `unscoped selector: ${sel}`)
}

// ---- 2. Copy: about Kedhareswer, nothing lifted from the reference ---------
assert.equal((src.match(/className="isc-cta"/g) || []).length, 1, "exactly one CTA")
assert.ok(src.includes('name = "Kedhar"') && ["Client 1", "Client 2", "Client 3"].every((c) => src.includes(c)), "copy is about Kedhareswer with Client placeholders")
for (const re of [/exper/i, /saint/i, /chapter one: the/i, /framer/i, /made by/i]) assert.doesNotMatch(src + demo, re, `reference identifier: ${re}`)
// captions are read whole by screen readers, typed only visually
assert.ok(src.includes('<span className="isc-sr">{captions[i]}</span>') && src.includes('className="isc-ghost" aria-hidden="true"'), "captions keep their full text for assistive tech and reserve their box")

// ---- 3. Choreography ------------------------------------------------------
const start = src.indexOf("// #region timeline")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "timeline region markers missing")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const B = h.ISC_BEATS
for (let i = 1; i < B.cap.length; i++) assert.ok(B.cap[i][0] >= B.cap[i - 1][1] - 1e-9, `caption ${i + 1} starts after caption ${i} is typed`)
assert.ok(B.handIn[1] <= B.faceIn[0], "insets arrive one after the other")
assert.ok(B.faceGrow[0] >= B.aOut[0], "the face inset grows as panel I leaves: the hand-off goes through an object")
assert.ok(B.cap[2][0] >= B.faceGrow[1], "panel II's captions wait until it has landed")
assert.ok(B.bOut[1] <= B.cIn[0] + 0.011, "panel II is gone before panel III comes up")
assert.ok(B.moonRise[0] >= B.cIn[0] && B.bootIn[0] >= B.moonRise[0], "moon rises with panel III, then the boot inset")
assert.ok(B.flood[0] > B.push[0] && B.outro[0] >= B.flood[1] - 0.011 && B.outro[1] < 1, "push, then flood, then the last line")
assert.ok(src.includes("moon.style.width") && src.indexOf('data-isc-moon=""') < src.indexOf('data-isc-steps=""'), "the moon is its own layer, drawn behind the panel")
assert.equal(h.iscTyped(10, 0), 0); assert.equal(h.iscTyped(10, 0.5), 5); assert.equal(h.iscTyped(10, 2), 10)
assert.ok(Math.abs(h.iscDamp(1 / 60, 0.18) * 2 - h.iscDamp(1 / 60, 0.18) ** 2 - h.iscDamp(2 / 60, 0.18)) < 1e-9, "damping is frame-rate independent")
for (const f of [h.iscEaseOut, h.iscEaseInOut]) { assert.equal(f(0), 0); assert.ok(Math.abs(f(1) - 1) < 1e-9) }

// ---- 4. Camera --------------------------------------------------------------
for (const [iw, ih, fw, fh] of [[1536, 1024, 1300, 866], [1536, 1024, 358, 465], [1024, 1536, 600, 833]]) {
  for (const z of [1, 1.4, 2.6]) for (const [fx, fy] of [[0, 0], [0.5, 0.43], [1, 1]]) {
    const c = h.iscCover(iw, ih, fw, fh, z, fx, fy)
    assert.ok(c.x <= 1e-9 && c.y <= 1e-9 && c.x + c.w >= fw - 1e-9 && c.y + c.h >= fh - 1e-9, "the image always covers the frame")
    assert.ok(Math.abs(c.w / c.h - iw / ih) < 1e-9, "aspect is kept")
  }
}
const c0 = h.iscCover(1536, 1024, 1200, 800, 2, 0.5, 0.5)
assert.ok(Math.abs(c0.x + c0.w / 2 - 600) < 1e-9 && Math.abs(c0.y + c0.h / 2 - 400) < 1e-9, "focal point sits at the frame's centre when the edges allow")

// ---- 5. Demo + wiring -------------------------------------------------------
assert.match(demo, /<InkwellScrollComic height="min\(100svh, 720px\)" \/>/, "demo is the component alone, bounded")
assert.match(demo, /from "@\/components\/ui\/inkwell-scroll-comic"/)
assert.ok(tsconfig.includes('"@/components/ui/inkwell-scroll-comic": ["./components/inkwell-scroll-comic/inkwell-scroll-comic.tsx"]'), "tsconfig path line")
for (const f of [...new Set([...src.matchAll(/assets \+ "([a-z-]+\.webp)"/g)].map((m) => m[1]))]) readFileSync(new URL(`../dev/public/inkwell-scroll-comic/${f}`, import.meta.url))

console.log("inkwell-scroll-comic: ok")
