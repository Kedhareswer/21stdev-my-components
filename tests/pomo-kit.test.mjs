// Runnable check for components/pomo-kit: install safety, the lifted maths and the things the other Pomo
// pieces rely on (every export they import, every token they read, every icon name).
// Run: node tests/pomo-kit.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "pomo-kit"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react only")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/pomo-kit"/, "demo imports the installed path")
assert.match(demo, /height="min\(100svh, 900px\)"/, "the demo has a bounded height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height: props\.height \?\? "100svh"/, "the sheet's height defaults to a definite length")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion:reduce/, "reduced motion is honoured")
const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]).filter((u) => !u.startsWith("http://www.w3.org/"))
assert.equal(urls.length, 1, "one outside URL")
assert.match(urls[0], /^https:\/\/fonts\.googleapis\.com\/css2\?family=Patrick\+Hand&family=Hanken\+Grotesk/, "and it is the font stylesheet")

// ---- scoped CSS -----------------------------------------------------------
const css = src.slice(src.indexOf("const CSS = ["), src.indexOf('].join("\\n")'))
assert.ok(css.length > 2000, "found the CSS block")
assert.doesNotMatch(css, /`|\$\{/, "no backticks or template holes in the CSS")
assert.doesNotMatch(css, /@import/, "no @import")
const lines = [...css.matchAll(/^\s*"(.*)",?$/gm)].map((m) => m[1])
for (const l of lines) {
  for (const rule of l.split("}").filter((r) => r.includes("{"))) {
    const sel = rule.slice(0, rule.indexOf("{")).trim()
    if (!sel || sel.startsWith("@") || /^(from|to|\d+%)$/.test(sel)) continue
    if (/^[a-z-]+:/.test(sel) && !sel.startsWith(":where")) continue // a declaration carried over from the line before
    for (const one of sel.split(",")) {
      assert.match(one.trim(), /^(\.pomo\b|:where\(\.dark\) \.pomo\b)/, "selector is scoped under .pomo: " + one)
    }
  }
}
for (const t of ["paper", "surface", "shelf", "card", "ink", "on-ink", "soft", "me", "tomato", "leaf", "mustard", "blue", "plum", "line", "out", "inout", "r-pill", "r-chip", "r-card", "r-bubble"])
  assert.ok(css.includes("--pm-" + t + ":"), "token --pm-" + t)
assert.match(css, /:where\(\.dark\) \.pomo\{--pm-paper:/, "dark palette lives under .dark")
assert.match(css, /data-platform=android\]\{[^}]*--pm-r-pill:18px/, "android squares the pills")
for (const p of ["crouch", "cheer", "held", "wall", "pancake", "think", "wave"]) assert.ok(css.includes("[data-pose=" + p + "]"), "pose " + p)

// ---- exports the other pieces import --------------------------------------
for (const e of ["PomoRoot", "PomoStyles", "Pomo", "PomoPhone", "PomoIcon", "PomoRound", "PomoInkButton", "PomoChip", "PomoBubble", "PomoCheck", "PomoComposer", "PomoSticker", "PomoUnderline", "PomoRoll", "PomoKit", "clamp", "damp", "fmtHours", "fitScale"])
  assert.match(src, new RegExp("export (function|const) " + e + "\\b"), "exports " + e)
const iconBlock = src.slice(src.indexOf("const ICONS"), src.indexOf("export type PomoIconName"))
const iconNames = [...iconBlock.matchAll(/^  ([a-z]+): "/gm)].map((m) => m[1])
assert.equal(iconNames.length, 27, "27 icons")
const typeBlock = src.slice(src.indexOf("export type PomoIconName"), src.indexOf("export const POMO_ICON_NAMES"))
for (const n of iconNames) assert.ok(typeBlock.includes('"' + n + '"'), "icon " + n + " is in the PomoIconName type")
assert.match(src, /style=\{\{ zoom: z \}/, "the phone shrinks with zoom, never transform: scale")
assert.match(src, /ro\.disconnect\(\)/, "the ResizeObserver is released")
assert.match(src, /removeEventListener\("pointermove", move\)/, "the pointer listener is removed")
assert.match(src, /clearTimeout\(t1\)[\s\S]{0,40}clearTimeout\(t2\)/, "blink timers are cleared")

// ---- lifted maths ---------------------------------------------------------
const M = await liftRegion(src, "pomo-math")
assert.equal(M.clamp(5, 0, 1), 1)
assert.equal(M.clamp(-5, 0, 1), 0)
assert.equal(M.fmtHours(90), "1 h 30")
assert.equal(M.fmtHours(30), "0 h 30")
assert.equal(M.fmtHours(240), "4 h 00")
assert.equal(M.fmtHours(-5), "0 h 00")
assert.equal(M.fitScale(2000, 2000), 1, "never grows past 1")
assert.ok(Math.abs(M.fitScale(1000, 444) - 420 / 868) < 1e-9, "fits the height")
assert.ok(Math.abs(M.fitScale(231, 2000) - 0.5) < 1e-9, "fits the width")
assert.equal(M.fitScale(0, 0), 1, "an unmeasured box does not collapse the phone")
let v = 0
for (let i = 0; i < 400; i++) v = M.damp(v, 1, 1 / 60, 0.2)
assert.ok(Math.abs(v - 1) < 1e-6, "damping reaches its target")
const big = M.damp(0, 1, 5, 0.2)
const cap = M.damp(0, 1, 0.05, 0.2)
assert.equal(big, cap, "a long frame is clamped to 50 ms")
let a = 0
for (let i = 0; i < 60; i++) a = M.damp(a, 1, 1 / 60, 0.3)
let b = 0
for (let i = 0; i < 120; i++) b = M.damp(b, 1, 1 / 120, 0.3)
assert.ok(Math.abs(a - b) < 1e-9, "same result at 60 and 120 fps")

console.log("pomo-kit: ok")
