// Install-safety checks for components/wordmark-card-hero.
// Run: node tests/wordmark-card-hero.test.mjs
import assert from "node:assert/strict"
import { checkHero } from "./_reel-hero.mjs"

const { src, css } = checkHero("wordmark-card-hero", { prefix: "wch", images: ["client-1.webp", "client-2.webp", "client-3.webp"] })

assert.match(src, /textLength=\{w\} lengthAdjust="spacingAndGlyphs"/, "the wordmark's ink is pinned to the full width")
assert.match(src, /preserveAspectRatio="xMidYMin meet"/, "and scales with the frame, never distorting")
assert.match(css, /@container \(max-aspect-ratio:1\/1\)\{\.wch-wide\{display:none\}\.wch-narrow\{display:block\}/, "tall frames break the name over two lines")
assert.match(src, /const STRIPS = \d+/, "cards curl: each is a chain of hinged strips")
assert.match(css, /\.wch-shadows\{[^}]*filter:blur[^}]*mix-blend-mode:multiply/, "the cards cast soft shadows across the letters")
assert.match(src, /position: "absolute", width: 1, height: 1, overflow: "hidden"/, "the name is readable to screen readers (the SVG lines are aria-hidden)")
assert.match(css, /\.wch-ghost\{[^}]*animation:wch-fly/, "cards fly in as a ghost and resolve")
console.log("wordmark-card-hero: ok")
