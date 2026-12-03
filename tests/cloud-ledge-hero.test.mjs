// Install-safety and layout check for components/cloud-ledge-hero.
// Run: node tests/cloud-ledge-hero.test.mjs
//
// The first half asserts the rules that only fail once the file is installed
// somewhere else. The second half lifts the "// #region layout" block out of
// the component and runs it: the art always covers the card, land never sits
// under the copy (only the pole may cross the word's lower half), and the
// designer stays above the footer line.
import assert from "node:assert/strict"
import { readFileSync, statSync } from "node:fs"

const src = readFileSync(new URL("../components/cloud-ledge-hero/cloud-ledge-hero.tsx", import.meta.url), "utf8")
const demo = readFileSync(new URL("../components/cloud-ledge-hero/demo.tsx", import.meta.url), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.match(src, /height = "100svh"/, "root height defaults to a definite length")
assert.match(src, /style=\{\{ height, width: "100%"/, "root carries the height prop")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full: percentage heights collapse once installed")
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /`/, "no backticks in the file")
assert.doesNotMatch(src, /\$\{/, "no ${ in the file")
assert.doesNotMatch(src, /useRef</, "no useRef generics")
assert.doesNotMatch(src, /"(\*|body|html|:root)\{/, "no bare global resets")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")
assert.match(demo, /from "@\/components\/ui\/cloud-ledge-hero"/, "demo imports the installed path")
assert.match(demo, /height="min\(100svh, 900px\)"/, "demo fills the viewport up to 900 px, so it is full screen yet bounded in 21st's preview")
assert.ok(tsconfig.includes('"@/components/ui/cloud-ledge-hero"'), "tsconfig needs its paths line")
assert.ok(!/var\(--color-/.test(src), "fixed palette: no theme tokens")
assert.ok(!/text-foreground|bg-foreground|getComputedStyle/.test(src), "colour never comes from the host")

// Preflight guards: the paintings are laid out at their on-screen size.
assert.ok(src.includes(".cle-root img{max-width:none}"), "CSS guard against img max-width:100%")
assert.equal((src.match(/maxWidth: "none"/g) || []).length, 2, "inline guard on both paintings")
assert.equal((src.match(/width=\{imgW\}/g) || []).length, 2, "both paintings carry explicit width")
assert.equal((src.match(/height=\{imgH\}/g) || []).length, 2, "both paintings carry explicit height")
assert.doesNotMatch(src, /scale\(/, "nothing is enlarged with transform: scale")

// Pictures come from the catalog site and exist locally.
assert.ok(src.includes('"https://kedhar-components.pages.dev/cloud-ledge-hero/"'), "image base is the catalog")
const hosts = new Set((src.match(/https:\/\/[a-z0-9.-]+/gi) || []).map((u) => u.toLowerCase()))
for (const h of hosts) assert.ok(["https://kedhar-components.pages.dev", "https://fonts.googleapis.com"].includes(h), "unexpected host " + h)
for (const n of ["sky", "cliff"]) {
  assert.ok(src.includes('"' + n + '.webp"'), "uses " + n)
  const size = statSync(new URL("../dev/public/cloud-ledge-hero/" + n + ".webp", import.meta.url)).size
  assert.ok(size > 20000 && size < 400000, n + ".webp present and light")
}

// No identifiers from the reference; copy about Kedhareswer, one CTA.
for (const banned of [/sukoya/i, /infinity/i, /on the edge of/i, /29\.53/, /35\.42/, /web\s*•\s*product\s*•\s*brand/i, /framer/i]) assert.doesNotMatch(src, banned, "no reference identifiers: " + banned)
assert.ok(src.includes('eyebrow = "Kedhareswer, designing from"') && src.includes('word = "elsewhere"'), "copy is about Kedhareswer")
assert.equal((src.match(/className="cle-cta/g) || []).length, 1, "exactly one CTA")

// Motion: reduced motion, pausing, eased inputs, wrappers vs animated children.
assert.ok(src.includes('matchMedia("(prefers-reduced-motion: reduce)")'), "JS checks reduced motion")
assert.ok(src.includes("@media (prefers-reduced-motion:reduce)"), "CSS honours reduced motion")
assert.ok(src.includes("new IntersectionObserver") && src.includes("document.hidden"), "the loop idles offscreen and hidden")
assert.ok(src.includes("easeFor(dt, 0.07)") && src.includes("easeFor(dt, 0.09)"), "pointer and letters are eased, frame-rate independent")
assert.ok(src.includes('ref={skyRef} className="cle-l"') && src.includes('<div className="cle-drift">'), "parallax on the wrapper, drift on a child")
assert.ok(src.includes('className="cle-ch cle-in"') && src.includes('className="cle-ci"'), "letters: build-in on the outer span, pointer transform on the inner")
assert.ok(src.includes(".cle-root:not([data-ready=true]) .cle-in{opacity:0}"), "nothing shows before fonts, paintings and layout are ready")
assert.ok(src.includes('document.fonts.load("italic 340 80px Fraunces"'), "waits for the real face")
// build-in beats of about 0.35 s, in order
const beat = src.match(/const BEAT = \{([^}]*)\}/)[1]
const times = [...beat.matchAll(/(\w+): ([\d.]+)/g)].map((m) => Number(m[2]))
for (let i = 1; i < times.length; i++) {
  const step = times[i] - times[i - 1]
  assert.ok(step >= 0.3 && step <= 0.4, "beat " + i + " is " + step.toFixed(2) + " s")
}

// --- the layout, executed -------------------------------------------------
const start = src.indexOf("// #region layout")
const end = src.indexOf("// #endregion layout")
assert.ok(start > 0 && end > start, "layout region present")
const body = src
  .slice(start, end)
  .replace(/export interface \w+ \{[^}]*\}/g, "")
  .replace(/export /g, "")
  .replace(/\(b: \{[^)]*\}, cx: number\)/, "(b, cx)")
  .replace(/: (number|boolean|TextRect\[\])/g, "")
const m = new Function(body + "\nreturn { ART_W, ART_H, BLEED, LAND, LAPTOP, POLE_COLS, TEXT_GAP, mode, artBox, landTop, lift, easeFor, wordSize }")()

assert.equal(m.LAND.length, 48)
assert.ok(m.LAND.every((v) => v >= 0 && v <= m.ART_H), "land tops are art rows")
assert.deepEqual(m.POLE_COLS, [12, 13, 14])
assert.ok(m.POLE_COLS.every((i) => m.LAND[i] < 360), "the pole columns are the tall ones")

// Copy blocks as the browser lays them out (approximate): word, eyebrow, side.
const copy = (W, H) => {
  const md = m.mode(W)
  const padT = Math.max(58, 0.044 * W), padX = Math.min(60, Math.max(20, 0.036 * W))
  const fs = m.wordSize(W, H)
  const eb = padT + Math.min(20, Math.max(13, 0.013 * W)) * 1.3
  const word = { l: padX, r: padX + fs * 3.4, t: eb + 6, b: eb + 6 + fs * 0.92 }
  const side = md === "phone" ? { l: padX, r: W - padX, t: word.b + 18, b: word.b + 18 + 106 } : { l: W - padX - Math.min(0.3 * W, 340), r: W - padX, t: word.b - 130, b: word.b }
  return [word, { l: padX, r: padX + 280, t: padT, b: eb }, side]
}
const SIZES = [[1440, 900], [1280, 720], [1920, 900], [1024, 768], [390, 844], [674, 420], [1536, 776], [1440, 720], [1920, 720], [1920, 1080]]
for (const [W, H] of SIZES) {
  const text = copy(W, H)
  const foot = H - Math.min(38, Math.max(16, 0.026 * W)) - Math.min(36, Math.max(26, 0.024 * W)) / 2
  const b = m.artBox(W, H, text, foot)
  const tag = W + "x" + H + ": "
  // covers the card plus the bleed on every side
  assert.ok(b.x <= -m.BLEED + 0.01 && b.y <= -m.BLEED + 0.01, tag + "covers top-left with bleed")
  assert.ok(b.x + b.w >= W + m.BLEED - 0.01 && b.y + b.h >= H + m.BLEED - 0.01, tag + "covers bottom-right with bleed")
  // the designer stays above the footer line and on the card
  const lx = b.x + m.LAPTOP.x * b.s, ly = b.y + m.LAPTOP.y * b.s
  assert.ok(ly <= foot + 0.5, tag + "laptop above the footer line")
  assert.ok(lx > 0 && lx < W, tag + "laptop on the card")
  // land never under text; the pole only under the word's lower half
  const col = (m.ART_W / m.LAND.length) * b.s
  text.forEach((t, k) => {
    for (let i = 0; i < m.LAND.length; i++) {
      const x0 = b.x + i * col, x1 = x0 + col
      if (x1 <= t.l || x0 >= t.r) continue
      const top = b.y + m.LAND[i] * b.s
      const floor = k === 0 && m.POLE_COLS.includes(i) ? t.t + (t.b - t.t) * 0.5 : t.b + m.TEXT_GAP
      assert.ok(top >= floor - 1, tag + "rect " + k + " col " + i + ": land at " + top.toFixed(1) + " above " + floor.toFixed(1))
    }
  })
}
// with no copy the art rests on the bottom edge, centred
const free = m.artBox(1440, 720)
assert.ok(Math.abs(free.y + free.h - (720 + m.BLEED)) < 0.01 && free.drop === 0, "no copy: rests on the bottom edge")
assert.ok(Math.abs(free.x + free.w / 2 - 720) < 0.01, "no copy: centred")

// word size: ~55-60% ink on ordinary desktops, phone fills the width
assert.ok(m.wordSize(1440, 900) / 1440 > 0.17, "desktop word is huge")
assert.ok(m.wordSize(390, 844) / 390 > 0.19, "phone word fills the width")
assert.ok(m.wordSize(1920, 720) < m.wordSize(1440, 720) + 60, "very wide, short cards shrink the word")

// the letter response peaks at the light and falls off
assert.equal(m.lift(0), 1)
assert.ok(m.lift(1) < 0.25 && m.lift(2) < 0.01, "falls off within two letter-heights")
// easing is frame-rate independent: two 8 ms steps equal one 16 ms step
const e8 = m.easeFor(8.335, 0.07), e16 = m.easeFor(16.67, 0.07)
assert.ok(Math.abs(1 - (1 - e8) * (1 - e8) - e16) < 1e-9, "frame-rate independent")

console.log("cloud-ledge-hero: ok")
