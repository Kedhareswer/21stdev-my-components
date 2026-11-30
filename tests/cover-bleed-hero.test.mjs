// Install-safety and behaviour checks for components/cover-bleed-hero.
// Run: node tests/cover-bleed-hero.test.mjs
import assert from "node:assert/strict"
import { checkHero } from "./_reel-hero.mjs"

const { src, css } = checkHero("cover-bleed-hero", { prefix: "cbh", images: ["camera.webp", "friends.webp", "table.webp", "lights.webp"] })

assert.match(css, /\.cbh-l1\{[^}]*left:/, "line one is set flush left")
assert.match(css, /\.cbh-l2\{[^}]*right:[^}]*text-align:right/, "line two is pushed to the right edge (the grid break)")
assert.match(css, /\.cbh-cam\{[^}]*top:calc\(var\(--cbh-seam\) - var\(--cbh-cw\) \* \.5\)/, "the camera is centred on the seam between type and photo")
assert.match(css, /\.cbh-photo\{[^}]*left:0;right:0;bottom:0/, "the photo runs edge to edge")
assert.match(src, /<button type="button" className="cbh-cam/, "the camera is a real button")
assert.match(src, /aria-label="Take the next photo"/, "and says what it does")
assert.match(src, /setShot\(\(s\) => \(s \+ 1\) % Math\.max\(1, photos\.length\)\)/, "clicking steps through the photos and wraps")
assert.match(css, /\.cbh-flash\[data-k\]\{animation:cbh-flash/, "each shot fires a flash")
assert.match(css, /\.cbh-shift img\{[^}]*transition:opacity \.01s linear \.12s/, "photos swap under the flash at its peak, never as a crossfade")
assert.match(css, /drop-shadow\(22px 30px 18px/, "the camera casts a shadow onto the photo")
console.log("cover-bleed-hero: ok")
