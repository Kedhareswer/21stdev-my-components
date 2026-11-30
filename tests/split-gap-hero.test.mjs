// Install-safety and layout checks for components/split-gap-hero.
// Run: node tests/split-gap-hero.test.mjs
import assert from "node:assert/strict"
import { checkHero } from "./_reel-hero.mjs"

const { src, css } = checkHero("split-gap-hero", { prefix: "sgh", images: ["console.webp"] })

assert.match(src, /<h1 className="sgh-row"/, "the two halves and the product are one sentence (one h1)")
assert.match(css, /\.sgh-row\{[^}]*justify-content:center;gap:var\(--sgh-gap\)/, "one shared gap on both sides of the product, so the gaps are equal by construction")
assert.match(src, /left\.length \+ right\.length/, "type size is fitted to the headline so it never overflows the width")
assert.match(css, /\.sgh-field\{[^}]*border-radius:50%/, "a curved horizon")
assert.match(css, /\.sgh-shadow\{[^}]*radial-gradient/, "the product has a soft contact shadow")
assert.match(css, /\.sgh-l span\{[^}]*rotateY\(calc\(16deg/, "left half leans towards the product")
assert.match(css, /\.sgh-r span\{[^}]*rotateY\(calc\(-16deg/, "right half leans towards the product")
// build-in order: product, left half, right half
const delay = (cls) => parseFloat(src.match(new RegExp('className="' + cls + '[^"]*" style=\\{\\{ \\["--d" as string\\]: "([\\d.]+)s"'))[1])
assert.ok(delay("sgh-prod sgh-drop") < delay("sgh-half sgh-l") && delay("sgh-half sgh-l") < delay("sgh-half sgh-r"), "product lands, then the left half, then the right")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{[^}]*\.sgh-drop[^}]*animation:none/, "reduced motion skips the build-in")
console.log("split-gap-hero: ok")
