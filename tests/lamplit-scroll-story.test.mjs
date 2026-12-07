// Install-safety, copy, asset and choreography checks for lamplit-scroll-story.
// Run: node tests/lamplit-scroll-story.test.mjs

import assert from "node:assert/strict"
import { readFileSync, existsSync, statSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/lamplit-scroll-story/", import.meta.url)
const src = readFileSync(new URL("lamplit-scroll-story.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
const urls = [...new Set([...src.matchAll(/https?:\/\/[^\s"'`)]+/g)].map((m) => m[0]))]
assert.deepEqual(urls.sort(), [
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap",
  "https://kedhar-components.pages.dev/lamplit-scroll-story/",
].sort(), "only the font and the image folder are remote")
assert.ok(src.includes('height = "min(100svh, 900px)"'), "height defaults to a definite, bounded length")
assert.match(demo, /height="min\(100svh, 720px\)"/, "demo uses a bounded px height for 21st's preview")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.lss-root \{[^}]*width: 100%[^}]*box-sizing: border-box/, "root fills its host and sizes its own padding")
assert.match(src, /\.lss-img \{[^}]*max-width: none/, "images override Preflight's max-width")
assert.equal((src.match(/maxWidth: "none"/g) || []).length >= 2, true, "inline maxWidth none on every picture")
assert.ok(src.includes("background: mix(\"bg\")") && src.includes("color: mix(\"ink\")"), "fixed palette set on the root, never inherited")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("data-audit-noscroll"), "the frame scrolls inside itself, not its host")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()") && src.includes('removeEventListener("scroll"'), "loop, observer and listener torn down")
assert.doesNotMatch(src, /useRef<|useState<|useMemo<|useCallback</, "no hook generics (the 21st CLI tokenizer hangs on them)")
assert.doesNotMatch(src, /scale\((?!X)/, "no scaled pixels: plates are laid out at size, only the 1 px rail uses scaleX")
assert.doesNotMatch(src, /visibility\s*:/, "no visibility swaps mid motion")
assert.doesNotMatch(src, /<filter|feTurbulence|feGaussianBlur|feSpecular/, "no SVG filters")

const css = src.match(/const LSS_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/gm)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".lss-")), `unscoped selector: ${sel}`)
}
// the light is a mask driven by a variable; nothing animates a filter
assert.match(css, /\.lss-on \{[^}]*mask-image: radial-gradient\(circle at var\(--sx\) var\(--sy\)[^}]*var\(--rad\)/, "the light pool is a radial mask on the lit copy")
assert.doesNotMatch(css, /filter\s*:/, "no runtime filters at all: the bleed is baked offline")
assert.match(css, /\.lss-bleed \{[^}]*left: -30\.2%; top: -30\.1%; width: 160\.4%; height: 160\.2%/, "the bleed sits exactly on its plate (30% edge-extended on every side)")
assert.match(css, /\.lss-bleed-on \{[^}]*circle at var\(--bx\) var\(--by\)[^}]*var\(--rad\) \/ 1\.603/, "the bleed's light grows with the plate's, at the same pixel reach")
// keep text and controls out of 21st's preview corners
assert.doesNotMatch(css, /\.lss-eyebrow \{[^}]*grid-column: 1/, "no text in the top-left corner")
assert.match(css, /\.lss-cta \{[^}]*justify-self: end/, "the CTA is top right")
assert.match(css, /\.lss-foot \{[^}]*left:/, "the counter is bottom left")
assert.match(css, /\.lss-cord \{[^}]*left: calc\(var\(--lss-g\) \+ 18cqw\)/, "the cord hangs clear of the top-left toolbar")

// ---- 2. The switch is a real control --------------------------------------
assert.match(src, /<button type="button" className="lss-pull" aria-pressed=\{on\} aria-label="Lamp light" onClick=\{toggle\}>/, "pull cord is a button with aria-pressed")
assert.match(css, /\.lss-pull \{[^}]*height: 44px/, "44 px hit target")
assert.match(css, /\.lss-pull:focus-visible/, "visible keyboard focus")
assert.ok(src.includes("defaultOn = false"), "starts in the dark")
assert.ok(src.includes("Pull for light"), "a clear hint to switch it on")

// ---- 3. Copy: about Kedhareswer, one CTA ------------------------------------
assert.equal((src.match(/className="lss-cta"/g) || []).length, 1, "exactly one CTA")
assert.ok(src.includes("Kedhareswer"), "copy is about Kedhareswer")
assert.ok(["Client 1", "Client 2", "Client 3", "Project 01", "Project 02"].every((c) => src.includes(c)), "placeholders")
for (const re of [/instagram/i, /design-shop/i, /chatgpt/i, /openai/i, /framer/i, /ikea/i, /flos/i, /artemide/i]) {
  assert.doesNotMatch(src + demo, re, `third-party name or identifier: ${re}`)
}
assert.match(tsconfig, /"@\/components\/ui\/lamplit-scroll-story"/, "tsconfig path registered")
assert.match(demo, /@\/components\/ui\/lamplit-scroll-story/, "demo imports the install path")

// ---- 4. Assets: every off/on pair exists, same size, no duplicates ----------
const plates = [...src.matchAll(/plate: \{ off: "([^"]+)", on: "([^"]+)", bleed: \["([^"]+)", "([^"]+)"\], size: \[(\d+), (\d+)\], crop: \[(\d+), (\d+), (\d+), (\d+)\], light: \[(\d+), (\d+)\]/g)]
assert.equal(plates.length, 3, "three chapters, three plates")
const files = plates.flatMap((m) => [m[1], m[2]])
const bleeds = new Map(plates.flatMap((m) => [[m[1], m[3]], [m[2], m[4]]]))
assert.equal(new Set(files).size, 6, "no picture used twice")
const pub = new URL("../dev/public/lamplit-scroll-story/", import.meta.url)
const webpSize = (f) => {
  const buf = readFileSync(new URL(f, pub))
  assert.equal(buf.toString("ascii", 0, 4), "RIFF", f + " is a webp")
  const chunk = buf.toString("ascii", 12, 16)
  if (chunk === "VP8 ") return [buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff]
  if (chunk === "VP8L") { const b = buf.readUInt32LE(21); return [(b & 0x3fff) + 1, ((b >> 14) & 0x3fff) + 1] }
  return [1 + buf.readUIntLE(24, 3), 1 + buf.readUIntLE(27, 3)]
}
for (const m of plates) {
  const [off, on, W, H, cx, cy, cw, ch, lx, ly] = [m[1], m[2], ...m.slice(5).map(Number)]
  for (const f of [off, on]) {
    assert.ok(existsSync(new URL(f, pub)), f + " exists in dev/public")
    assert.deepEqual(webpSize(f), [W, H], f + " matches its declared size")
    assert.ok(statSync(new URL(f, pub)).size < 400 * 1024, f + " stays light")
    const bleed = bleeds.get(f)
    assert.ok(existsSync(new URL(bleed, pub)), bleed + " exists")
    const [bw, bh] = webpSize(bleed)
    assert.ok(Math.abs(bw / bh - (W * 1.604) / (H * 1.602)) < 0.01, bleed + " has its plate's padded aspect")
  }
  assert.ok(cx >= 0 && cy >= 0 && cx + cw <= W && cy + ch <= H, off + " crop inside the picture")
  assert.ok(lx > cx && lx < cx + cw && ly > cy && ly < cy + ch, off + " light source inside the crop")
}

// a host that re-renders (passing chapters inline, storing onLightChange) must never reset the lamp
assert.match(src, /const lightRef = React\.useRef\(\{ light: defaultOn \? 1 : 0/, "light level lives in a ref, outside the effect")
assert.match(src, /\}, \[n\]\)/, "the loop effect does not re-run on chapters or defaultOn")
assert.match(src, /\{p\.bleed && \(/, "the bleed is optional, so custom chapters need no extra files")

// ---- 5. Choreography -------------------------------------------------------
const start = src.indexOf("// #region choreography")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "choreography region markers missing")
const h = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
// damping is frame-rate independent and never overshoots
const step = (dt, steps) => { let c = 0; for (let k = 0; k < steps; k++) c = h.lssDamp(c, 1, dt); return c }
assert.ok(Math.abs(step(1 / 60, 2) - step(1 / 30, 1)) < 1e-9, "two 60 Hz steps equal one 30 Hz step")
assert.ok(Math.abs(step(1 / 144, 144) - step(1 / 60, 60)) < 1e-9, "same after one second at 144 Hz and 60 Hz")
assert.ok(step(1 / 60, 600) <= 1, "never overshoots")
assert.doesNotMatch(src, /\+= \([^)]*\) \* 0\.\d+/, "no per-frame lerp constants")
// light: about a second on, a little quicker off, eased at both ends
assert.ok(h.LSS_ON_S >= 0.9 && h.LSS_ON_S <= 1.3, "light eases on over about a second")
assert.ok(h.LSS_OFF_S < h.LSS_ON_S && h.LSS_OFF_S >= 0.5, "and off a little quicker")
assert.equal(h.lssEase(0), 0); assert.equal(h.lssEase(1), 1)
const slope = (t) => (h.lssEase(t + 1e-4) - h.lssEase(t)) / 1e-4
assert.ok(slope(0) < 0.01 && slope(1 - 1e-4) < 0.01, "zero velocity at both ends: never snaps")
for (let k = 1; k <= 100; k++) assert.ok(h.lssEase(k / 100) >= h.lssEase((k - 1) / 100), "monotone")
assert.ok(Math.abs(h.lssLightDuration(0.5, 1) - h.LSS_ON_S / 2) < 1e-9, "reversing part-way takes the remaining share")
assert.ok(h.lssLightDuration(0.99, 1) >= 0.12, "never a zero-length jump")
// the pool covers nothing when off and the whole picture (past the feather) when on
assert.equal(h.lssRadius(0), 0)
assert.ok(h.lssRadius(1) - h.LSS_FEATHER >= 100, "fully on, the soft edge has left the picture")
assert.equal(h.lssMix([0, 0, 0], [10, 20, 30], 0), "rgb(0, 0, 0)")
assert.equal(h.lssMix([0, 0, 0], [10, 20, 30], 1), "rgb(10, 20, 30)")
// the strip lands exactly on each chapter
for (const n of [2, 3, 5]) for (let i = 0; i < n; i++) {
  assert.equal(h.lssStrip(i / (n - 1), n), i, `chapter ${i} of ${n} sits at rest at its stop`)
  assert.equal(h.lssActive(i / (n - 1), n), i)
}
assert.ok(h.LSS_DEPTH.plate > 0 && h.LSS_DEPTH.copy < 0, "plate trails, copy leads: two depths")
assert.ok(h.lssTrack(3) > 2 && h.lssTrack(3) < 4, "scroll track is a few frame heights, not a marathon")

console.log("lamplit-scroll-story: all checks passed")
