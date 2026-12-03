// Install-safety, shader and layout checks for components/tessera-vista-hero.
// Run: node tests/tessera-vista-hero.test.mjs
//
// What breaks silently here: a tile size that lands on half pixels (a blurry mosaic at 1.5x), a
// texture read without CORS (a tainted, blank canvas), grout painted in a fixed colour (wrong in
// dark mode), copy or brands lifted from the reference, or a demo height that scrolls in 21st's frame.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"

const slug = "tessera-vista-hero"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety (the _reel-hero.mjs checks, except the demo height: this demo uses
// min(100svh, 900px), which fills 21st's 674x420 frame without scrolling, feedback-log 2026-11-29)
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, new RegExp('from "@/components/ui/' + slug + '"'), "demo imports the installed path")
assert.match(demo, /height="min\(100svh, 900px\)"/, "demo height is bounded by the frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "definite default height")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.ok(src.length < 60_000, "component stays lean, " + src.length)
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(/,(?![^(]*\))/)) assert.ok(/^(\.tv-|:where\(\.dark\) \.tv-)/.test(part.trim()), "unscoped selector " + part)
}
assert.match(css, /\.tv-root\{[^}]*width:100%/, "root states its width")
assert.match(css, /\.tv-root\{[^}]*container-type:size/, "root is the size container")
assert.match(css, /:where\(\.dark\) \.tv-root\{--tv-page:/, "a dark palette for the ?dark check")
assert.match(css, /\.tv-root img\{max-width:none/, "images override Preflight's max-width")
assert.match(css, /\.tv-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "stops work off screen")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--tv-") || v === "--d", "only its own variables: " + v)
const site = "https://kedhar-components.pages.dev/" + slug + "/"
const urls = [...new Set([...(src + demo).matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]))]
assert.deepEqual(urls.sort(), [site, urls.find((u) => u.startsWith("https://fonts.googleapis.com/"))].sort(), "only the pictures' base and the font sheet")
for (const f of ["painting.webp", "sea.webp"]) {
  assert.ok(src.includes('IMG + "' + f + '"'), "uses " + f)
  assert.ok(existsSync(new URL("../dev/public/" + slug + "/" + f, import.meta.url)), "image " + f)
}
for (const f of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/" + slug + "/" + f, import.meta.url)), "media " + f)
assert.match(src + readme, /Kedhareswer/, "copy is about Kedhareswer")

// Original content only: no reference brand, sales copy or real company logos.
for (const re of [/runcycle/i, /sales call/i, /AI agent/i, /install now/i, /try for free/i, /\b(ebay|stripe|aws|godaddy|cal\.com|inflection|meta)\b/i])
  assert.doesNotMatch(src + demo + readme, re, "nothing from the reference: " + re)
assert.match(src, /"Client 1", "Client 2", "Client 3"/, "placeholder client wordmarks")

// The shader: live tiles, prefiltered, crisp, transparent grout.
assert.match(src, /getContext\("webgl2"/, "renders with WebGL2")
assert.match(src, /img\.crossOrigin = "anonymous"/, "texture is read cross-origin")
assert.match(src, /gl\.generateMipmap/, "tiles read a prefiltered average")
assert.match(src, /textureLod\(uTex,uvOf\(c\),max\(0\.,log2\(s\*uTexel\)\)\)/, "mip level matches the tile size")
assert.match(src, /cell = Math\.max\(2, Math\.round\(tile \* dpr\)\)/, "tile size is whole device pixels")
assert.match(src, /tile = 1\.5,/, "fine 1.5 px tiles by default, so the painting reads in detail")
assert.match(css, /\.tv-track\{[^}]*animation:tv-marquee/, "the client row always scrolls")
assert.match(src, /canvas\.width = W/, "backing store follows CSS size x DPR")
assert.match(src, /o=vec4\(clamp\(col,0\.,1\.\)\*a,a\)/, "premultiplied output; grout stays transparent")
assert.match(src, /float lvl=4\.-clamp\(\(uIntro-delay\)/, "coarse-to-fine resolve")
assert.match(src, /texture\(uSea,uv\)/, "shimmer is driven by the water mask")
assert.match(src, /new ResizeObserver/, "resizes with its band")
assert.match(src, /WEBGL_lose_context/, "releases the WebGL context")

// Layout.
assert.match(css, /\.tv-hero\{display:grid;grid-template-columns:minmax\(0,1fr\) clamp\(/, "headline left, copy and pills in a right column, as in the reference")
assert.match(css, /@container \(max-width:767px\)\{[\s\S]*?\.tv-menu-btn\{display:inline-flex/, "nav folds below 768")
assert.match(css, /@container \(max-height:500px\)\{\.tv-strip\{display:none\}\}/, "client row steps aside in short frames")
assert.match(src, /e\.key === "Escape"/, "Escape closes the menu")
console.log(slug + ": ok")
