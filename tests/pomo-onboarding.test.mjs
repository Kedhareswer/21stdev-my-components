// Runnable check for components/pomo-onboarding: install safety and the rules the flow depends on.
// Run: node tests/pomo-onboarding.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, statSync } from "node:fs"

const slug = "pomo-onboarding"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const android = readFileSync(new URL("demo-android.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

const imports = [...src.matchAll(/^import[\s\S]*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react", "@/components/ui/pomo-kit"], "react plus the Pomo kit")
assert.match(readme, /pomo-kit/, "the README names the kit dependency")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-android.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
for (const d of [demo, android]) {
  assert.match(d, /from "@\/components\/ui\/pomo-onboarding"/, "demos import the installed path")
  assert.match(d, /height="min\(100svh, 900px\)"/, "demos have a bounded height")
  assert.doesNotMatch(d, /https?:\/\//, "demos are self-contained")
}
assert.match(android, /platform="android"/, "the android demo asks for android")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /props\.height \?\? "100svh"/, "height defaults to a definite length")
assert.doesNotMatch(src + demo + android, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, "colour never inherits from the host")
assert.doesNotMatch(src, /console\.log|debugger/, "no debug handles left in")
assert.match(src, /prefers-reduced-motion/, "reduced motion is honoured")
assert.doesNotMatch(src.replace(/http:\/\/www\.w3\.org\/[^"']*/g, ""), /https?:\/\//, "nothing is fetched; fonts come from the kit")

// scoped CSS: every rule starts with .pmo, no template syntax, no grid-centring on the root (it starves the phone of width)
const css = src.slice(src.indexOf("const CSS"), src.indexOf('.join("\\n")'))
assert.ok(css.length > 1500, "found the CSS block")
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, template holes or @import in the CSS")
for (const m of css.matchAll(/^\s*"([^"@][^{"]*)\{/gm)) {
  const sel = m[1].trim()
  if (/^(from|to|\d+%)/.test(sel)) continue
  for (const one of sel.split(",")) assert.match(one.trim(), /^\.pmo\b/, "selector is scoped under .pmo: " + one)
}
assert.doesNotMatch(css, /"\.pmo\{[^}]*place-items/, "the root does not shrink-wrap the phone")
assert.doesNotMatch(css, /ease-in[^-]/, "never ease-in")
assert.doesNotMatch(css, /scale\(0\)/, "nothing scales from zero")

// the flow
for (const t of ["Hi, I'm Pomo.", "What should I look after?", "Can I nudge you?", "How should I sound?", "All set, ", "Open Pomo", "So, what's on your plate"])
  assert.ok(src.includes(t.replace("'", "'")) || src.includes(t.replace("'", "&apos;")) || src.includes(t.replace("'", "\\'")), "screen text: " + t)
for (const t of ["My calendar", "Reminders", "Notes and drafts", "Email triage", "Daily plan"]) assert.ok(src.includes(t), "help row: " + t)
assert.equal((src.match(/<Pomo\b(?!Phone|Root|Round|Ink|Chip|Bubble|Check|Composer|Sticker|Underline|Roll|Icon)/g) || []).length, 1, "one mascot element persists through the whole flow")
assert.match(src, /role="radiogroup"/, "the voice cards are a radio group")
assert.match(src, /Escape/, "Escape goes back")
assert.match(src, /onDone/, "answers are handed to onDone")
assert.match(src, /clip-?[pP]ath/, "the splash field shrinks with a clip-path")
assert.doesNotMatch(src, /Framer|Pinterest|dribbble/i, "no reference identifiers")

console.log("pomo-onboarding: ok")
