// Shared install-safety checks for the five reel heroes (split, cover, orbit, wall, wordmark).
// Not a test file itself (node --test only picks up *.test.mjs); the hero tests import it.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

// Words and lines from the reference reel that must never ship.
const REFERENCE = [/altitude/i, /serus/i, /melius/i, /follow.?art/i, /run payments/i, /one global account/i, /protect your business/i, /one platform\./i, /every creative outcome/i, /a camera\b/i, /their story/i, /watch the work assemble/i, /creative director/i, /brief (him|our agent)/i]

/**
 * @param {string} slug
 * @param {{ prefix: string, imports?: string[], images: string[] }} o
 */
export function checkHero(slug, o) {
  const dir = new URL("../components/" + slug + "/", import.meta.url)
  const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
  const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
  const readme = readFileSync(new URL("README.md", dir), "utf8")

  assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), slug + ": folder holds only the publishable files")
  const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
  assert.deepEqual(imports, o.imports ?? ["react"], slug + ": imports")
  const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
  assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), slug + ": tsconfig paths line")
  assert.match(demo, new RegExp('from "@/components/ui/' + slug + '"'), slug + ": demo imports the installed path")
  assert.match(demo, /height=\{\d+\}/, slug + ": demo passes a px height (100svh renders huge in 21st's preview)")
  assert.match(src, /^"use client"/, slug + ": client component")
  assert.match(src, /height = "100svh"/, slug + ": definite default height")
  assert.doesNotMatch(src + demo, /\bh-full\b/, slug + ": no h-full")
  assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, slug + ": no generic hook type arguments")
  assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle\([^)]*\)\.color/, slug + ": colour never inherits from the host")
  assert.ok(src.length < 60_000, slug + ": component stays lean, " + src.length)

  const cssAt = src.indexOf("const CSS =")
  assert.ok(cssAt > -1, slug + ": has a CSS string")
  const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
  assert.doesNotMatch(css, /`|\$\{|@import/, slug + ": no backticks, ${ or @import in the CSS string")
  for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
    const sel = m[1].trim()
    if (!sel || /^(from|to|\d)/.test(sel)) continue
    for (const part of sel.split(",")) assert.ok(part.trim().startsWith("." + o.prefix + "-"), slug + ": unscoped selector " + part)
  }
  assert.match(css, new RegExp("\\." + o.prefix + "-root\\{[^}]*width:100%"), slug + ": root states its width")
  assert.match(css, new RegExp("\\." + o.prefix + "-root\\{[^}]*container-type:size"), slug + ": root is the size container")
  assert.match(css, /img\{[^}]*max-width:none/, slug + ": images override Preflight's max-width")
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, slug + ": CSS honours reduced motion")
  assert.match(src, /prefers-reduced-motion: reduce/, slug + ": JS honours reduced motion")
  assert.match(src, /new IntersectionObserver/, slug + ": stops work off screen")
  for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--" + o.prefix + "-") || v === "--d" || v === "--b", slug + ": only its own variables: " + v)

  const site = "https://kedhar-components.pages.dev/" + slug + "/"
  assert.ok(src.includes(site), slug + ": pictures come from the deployed site")
  for (const f of o.images) assert.ok(existsSync(new URL("../dev/public/" + slug + "/" + f, import.meta.url)), slug + ": image " + f)
  assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), slug + ": cover")
  assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), slug + ": thumb")

  for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, slug + ": nothing from the reference: " + re)
  assert.match(src + readme, /Kedhareswer/, slug + ": copy is about Kedhareswer")
  return { src, css }
}

/** Imports the code between `// #region <name>` and `// #endregion` as a module. */
export async function liftRegion(src, name) {
  const start = src.indexOf("// #region " + name)
  const end = src.indexOf("// #endregion", start)
  assert.ok(start > -1 && end > start, "region " + name + " markers missing")
  return import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
}
