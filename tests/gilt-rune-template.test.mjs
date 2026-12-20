// Install-safety, copy, timeline and rune checks for gilt-rune-template.
// Run: node tests/gilt-rune-template.test.mjs

import { existsSync } from "node:fs"
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"

const dir = new URL("../components/gilt-rune-template/", import.meta.url)
const src = readFileSync(new URL("gilt-rune-template.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. The folder ships the component and its demos, nothing else ----------
for (const f of readdirSync(dir)) assert.match(f, /^(gilt-rune-template\.tsx|demo(-[a-z]+)?\.tsx|README\.md)$/, `unexpected file ${f}`)
assert.ok(tsconfig.includes('"@/components/ui/gilt-rune-template": ["./components/gilt-rune-template/gilt-rune-template.tsx"]'), "tsconfig paths line present")

// ---- 2. Install safety --------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /@import/, "no @import")
const hosts = [...src.matchAll(/https?:\/\/([^/"'\s]+)/g)].map((m) => m[1])
assert.deepEqual([...new Set(hosts)].sort(), ["21st.dev", "fonts.googleapis.com", "github.com", "kedhar-components.pages.dev"], "fetches only the serif and its own work loops")
assert.doesNotMatch(src, /url\(|new Image\(/, "no stray remote images")
assert.equal((src.match(/<img /g) || []).length, 1, "one image: the menu's still of each piece")
assert.match(src, /<img src=\{p\.poster\} alt="" width=\{160\} height=\{90\}/, "menu stills come from the projects' posters, with a size")
assert.match(src, /\.gr-mrow img\{[^}]*max-width:none/, "menu stills guard Preflight")
// the work is shown, not framed: every default project plays a real loop with a still, both shipped in dev/public
for (const n of ["01", "02", "03"]) {
  assert.ok(src.includes(`video: MEDIA + "work-${n}.mp4", poster: MEDIA + "work-${n}.webp"`), `project ${n} plays its loop`)
  for (const ext of ["mp4", "webp"]) assert.ok(existsSync(new URL(`../dev/public/gilt-rune-template/work-${n}.${ext}`, import.meta.url)), `work-${n}.${ext} is in dev/public`)
}
assert.match(src, /<video muted loop playsInline preload="none"/, "loops are muted, inline and lazy")
assert.match(src, /p\.video\.pause\(\)/, "a loop pauses off screen")
assert.ok(src.includes('height = "100svh"'), "hero height defaults to a definite length")
assert.doesNotMatch(src, /className=["'`][^"'`]*\bh-full\b/, "no h-full")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.doesNotMatch(src, /console\.|debugger/, "no debug logging ships")
assert.doesNotMatch(src, /sessionStorage|localStorage/, "the intro is never gated on storage")
assert.doesNotMatch(src, /style\.overflow\s*=|overflow = "hidden"/, "no overflow-toggle scroll lock")
assert.doesNotMatch(src, /ctx\.filter|feTurbulence|feDisplacement/, "no canvas or SVG filters")
assert.ok(src.includes("Math.min(window.devicePixelRatio || 1, 2)"), "device pixel ratio is capped")
assert.match(src, /Math\.min\(Math\.max\(\(now - last\) \/ 1000, 0\), 0\.05\)/, "frame dt is clamped to [0, 0.05]")
assert.match(src, /useRef\(null as HTMLDivElement \| null\)/, "refs avoid the CLI tokenizer trap")
assert.doesNotMatch(src, /querySelectorAll</, "no generic querySelectorAll (CLI tokenizer)")
assert.ok(src.includes('getContext("webgl"'), "WebGL ink")
assert.ok(src.includes('aria-busy'), "the root reports the intro as busy")
assert.ok(src.includes('role="dialog"') && src.includes('aria-modal="true"'), "the phone menu is a modal dialog")
assert.ok(src.includes('"Escape"'), "Escape closes the menu")
assert.match(src, /footA\[i\] = 0\s+footB\[i\] = 1/, "footer strokes start whole, so the word never flashes off when the write ends")
assert.match(src, /\.gr-label\{[^}]*text-shadow/, "mono labels carry a dark halo so they stay legible over pale clouds")
assert.doesNotMatch(src, /\.clearRect\(0, 0, (W|sayW|p\.w|bw)\b/, "canvases clear in device pixels: a CSS-pixel clearRect at a fractional DPR leaves the last column uncleared")
assert.match(src, /ctx\.clearRect\(0, 0, ctx\.canvas\.width, ctx\.canvas\.height\)/, "wipe() clears the whole backing store")
assert.match(src, /uniform vec2 uTone/, "each plate bakes its own weather")
assert.match(src, /\.gr-plate\{[^}]*overflow:hidden/, "the plate clips its taller, drifting ink")

// Colours are fixed on the component's own root, never inherited from the host.
const pal = src.match(/const PALETTE = \{([\s\S]*?)\}/)
assert.ok(pal, "PALETTE present")
for (const t of ["--color-background", "--color-foreground", "--color-muted-foreground", "--color-border", "--color-primary"]) assert.ok(pal[1].includes(`"${t}"`), `palette sets ${t}`)
assert.ok(src.includes("style={PALETTE}"), "palette is inline on the root")
assert.doesNotMatch(src, /text-foreground|bg-foreground|bg-background/, "no host tokens")

// ---- 3. Scoped CSS ------------------------------------------------------------
const cssMatch = src.match(/const CSS = `([\s\S]*?)`/)
assert.ok(cssMatch, "CSS block is present")
const css = cssMatch[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
assert.doesNotMatch(css, /^\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.match(css, /\.gr-root canvas\{[^}]*max-width:none/, "canvas overrides Preflight's max-width")
assert.match(css, /\.gr-root\{[^}]*width:100%/, "root has a definite width")
assert.match(css, /\.gr-root\{[^}]*box-sizing:border-box/, "box-sizing is set on the root itself")
const stripped = css.replace(/@(media|supports|container)[^{]*\{/g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*[^}]*\}/g, "")
for (const match of stripped.matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = match[1].trim()
  if (/^(from|to|\d+%)$/.test(sel)) continue
  assert.ok(sel.split(/,(?![^(]*\))/).every((s) => s.trim().startsWith(".gr-")), `unscoped selector: ${sel}`)
}

// ---- 4. One filled CTA, copy about Kedhareswer with placeholders ---------------
assert.doesNotMatch(src, /gr-cta|gr-solid|gr-close-h|gr-cols/, "no filled button, no opaque nav bar, no headline-and-columns footer")
assert.match(src, /className="gr-big" href=\{mail\}/, "the closing inscription is itself the link to write to him")
assert.match(src, /closing = "WRITE TO ME"/, "the closing inscription invites, it does not repeat the name")
assert.match(src, /className="gr-pill"[^>]*aria-label="Menu"/, "past the hero the nav closes into the menu capsule")
assert.match(src, /if \(!reduce && p\.video && p\.seen/, "a plate burns open only when its project has media")
assert.match(src, /onClick=\{\(e\) => go\(e, "gr-p" \+ \(i \+ 1\)\)\}/, "menu rows scroll in place, not through the hash")
assert.match(src, /--gr-pw0/, "the capsule starts as wide as the row it replaces")
assert.match(src, /if \(!footSeen && travel >= 1\) footSeen = true/, "the inscription is written by the spark that drew the rule")
assert.match(src, /strokeDashoffset/, "the orb's ring shows how far you have read")
for (const p of ["Client 1", "Client 2", "Client 3", "Project 01", "Project 02", "Project 03"]) assert.ok(src.includes(p), `placeholder ${p}`)
assert.ok(src.includes('"mailto:" + email') || src.includes("mailto:"), "the CTA writes to his email")
assert.ok(src.includes('wordmark = "KEDHAR"') && src.includes('name = "Kedhareswer Naidu"'), "wordmark and name are his")
for (const bad of [/framer/i, /pinterest/i, /instrument serif/i, /lorem/i, /eurydice/i]) assert.doesNotMatch(src + demo + compact, bad, `reference identifier or slop default: ${bad}`)

// ---- 5. Demos: a px height inside a full-width wrapper ------------------------
for (const [name, d, h] of [["demo", demo, "720px"], ["demo-compact", compact, "420px"]]) {
  assert.ok(d.includes(`<GiltRuneTemplate height="${h}" />`), `${name} renders the template at ${h}`)
  assert.ok(d.includes('from "@/components/ui/gilt-rune-template"'), `${name} imports the installed path`)
}

// ---- 6. Timeline: lifted out of the component and run -------------------------
const region = src.match(/\/\/ #region timeline([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = region[1].replace(/: number\[\]/g, "").replace(/: number/g, "")
const { BEATS, inkAt, rulesAt, writeAt, countAt, counterAt, morphAt, beatAt, buildSchedule, strokeAt, damp } = new Function(
  `${js}; return { BEATS, inkAt, rulesAt, writeAt, countAt, counterAt, morphAt, beatAt, buildSchedule, strokeAt, damp }`,
)()
assert.equal(countAt(0), 0, "counter starts at 000")
assert.equal(countAt(BEATS.writeEnd), 100, "counter reaches 100 as the last stroke lands")
let prev = -1
for (let t = 0; t <= BEATS.end; t += 0.01) {
  const c = countAt(t)
  assert.ok(c >= prev, `counter never goes backwards (t=${t.toFixed(2)})`)
  prev = c
}
assert.equal(inkAt(0), 0, "the page opens on bare black")
assert.ok(rulesAt(BEATS.writeStart) > 0.9, "the crosshair is nearly drawn before the spark starts")
assert.ok(BEATS.countOut + 0.35 <= BEATS.morphStart, "the counter has left before the wordmark starts to move")
assert.ok(counterAt(BEATS.morphStart) < 1e-9, "no counter during the morph")
assert.ok(BEATS.writeEnd < BEATS.morphStart, "the word is finished before it moves")
assert.equal(morphAt(BEATS.morphStart), 0)
assert.equal(morphAt(BEATS.morphEnd), 1)
// Enter after the move: chrome and copy arrive late in the morph, staggered, never all at once.
assert.ok(BEATS.nav > BEATS.morphStart + 0.6 * (BEATS.morphEnd - BEATS.morphStart), "the nav waits for most of the morph")
assert.ok(BEATS.lede - BEATS.nav >= 0.25 && BEATS.after - BEATS.lede >= 0.25, "beats are staggered by at least 0.25 s")
assert.ok(BEATS.after + 0.8 <= BEATS.end + 0.01, "every beat has landed by the end")
assert.equal(beatAt(BEATS.lede, BEATS.lede), 0)
assert.equal(beatAt(BEATS.lede + 0.8, BEATS.lede), 1)
for (let t = 0; t < 1; t += 0.02) assert.ok(morphAt(t + BEATS.morphStart + 0.02) >= morphAt(t + BEATS.morphStart), "morph is monotonic")
assert.ok(Math.abs(damp(0, 1, 0.05, 0.45) - (1 - Math.exp(-0.05 / 0.45))) < 1e-12, "scroll easing is frame-rate independent")
const marks = buildSchedule([2.4, 1.1, 0.9, 2.2])
assert.ok(Math.abs(marks[marks.length - 1][1] - 1) < 1e-9, "the schedule ends at exactly 1")
for (let i = 1; i < marks.length; i++) assert.ok(Math.abs(marks[i][0] - marks[i - 1][1]) < 1e-9, "strokes follow with no gap")
assert.equal(strokeAt(1, 0.5, 0.9), 1)
assert.equal(strokeAt(0, 0.5, 0.9), 0)
assert.ok(writeAt(BEATS.writeEnd) === 1)

// ---- 7. Runes: every letter and digit, inside its own box ----------------------
const runeRegion = src.match(/\/\/ #region runes([\s\S]*?)\/\/ #endregion/)
assert.ok(runeRegion, "runes region present")
const rjs = runeRegion[1].replace(/^type .*$/gm, "").replace(/: Record<string, Glyph>/, "").replace(/\(word: string\)/, "(word)")
const { RUNES, wordUnits, GAP } = new Function(`${rjs}; return { RUNES, wordUnits, GAP }`)()
for (const ch of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789") {
  const g = RUNES[ch]
  assert.ok(g && g.s.length > 0, `glyph ${ch}`)
  for (const stroke of g.s) {
    assert.ok(stroke.length >= 2, `${ch}: strokes have two points`)
    for (const [x, y] of stroke) {
      assert.ok(x >= -0.001 && x <= g.w + 0.001, `${ch}: x ${x} inside its width ${g.w}`)
      assert.ok(y >= -0.13 && y <= 1.21, `${ch}: y ${y} inside the overshoot band`)
    }
  }
}
assert.ok(Math.abs(wordUnits("KEDHAR") - (6 * 0.56 + 5 * GAP)) < 1e-9, "KEDHAR width in units")
assert.ok(wordUnits("PROJECT 01") > wordUnits("PROJECT"), "spaces and digits add width")

console.log("gilt-rune-template: ok")
