// Install-safety and motion check for components/sealed-popup-letter.
// Run: node tests/sealed-popup-letter.test.mjs
//
// First half: source assertions for the rules that only fail once the file is
// installed somewhere else. Second half: lifts the "// #region timeline" block
// out of the component and runs it, so the opening keeps its order (seal,
// flap, slide, exit, open, pop, copy) and the fold geometry stays physical.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "sealed-popup-letter"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "root height defaults to a definite length")
assert.ok(src.includes("height,\n        width: \"100%\""), "root gets the height prop and width:100%")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full: percentage heights collapse once installed")
// 100svh alone renders huge in 21st's preview, and a fixed 720 scrolls in a 663 px window.
assert.match(demo, /height="min\(100svh, \d+px\)"/, "demo height is bounded and never taller than the window")
assert.match(demo, /from "@\/components\/ui\/sealed-popup-letter"/, "demo imports the installed path")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")

const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
const deps = { ...pkg.dependencies, ...pkg.devDependencies }
for (const i of imports) assert.ok(i === "react" || deps[i], "undeclared import " + i)
assert.deepEqual(imports, ["react"], "the component needs nothing but react")

// Own palette, set on the root; never the host's text colour.
assert.ok(src.includes('"--spl-ink": INK,') && src.includes('"--color-foreground": PAPER,'), "root sets its own palette")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle/, "never inherit host colours")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.doesNotMatch(css, /"\s*(\*|body|html|:root)\s*\{/, "no bare global resets")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".spl-"), "unscoped selector " + part)
}
assert.match(css, /\.spl-root img\{[^}]*max-width:none/, "images override Preflight's max-width")
assert.match(css, /container-type:size/, "root is the size container")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "stops work off screen")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--spl-"), "only its own variables: " + v)

// CSS 3D flattens a preserve-3d group that also clips, masks, filters or fades.
// Only leaf faces may carry those; the groups (.spl-g, .spl-world) carry none.
const groupRule = css.match(/\.spl-world,\.spl-g\{([^}]*)\}/)
assert.ok(groupRule && /preserve-3d/.test(groupRule[1]), "groups keep preserve-3d")
assert.doesNotMatch(groupRule[1], /overflow|clip|mask|filter|opacity/, "groups never flatten")
for (const m of src.matchAll(/className="spl-g"[^>]*style=\{\{([^}]*)\}\}/g)) {
  assert.doesNotMatch(m[1], /clipPath|mask|filter|opacity|overflow/, "a 3D group carries a flattening style: " + m[1])
}

// Images come from the deployed site, at the slug's own folder.
assert.ok(src.includes('export const SITE = "https://kedhar-components.pages.dev/sealed-popup-letter/"'), "assets live on the site")
for (const m of src.matchAll(/src: "([\w-]+\.webp)"/g)) assert.ok(readdirSync(new URL("../dev/public/" + slug + "/", import.meta.url)).includes(m[1]), "missing dev/public asset " + m[1])

// Real form, real buttons.
assert.match(src, /<label className="spl-sr" htmlFor=/, "the email field has a label")
assert.match(src, /type="email"/, "email input")
assert.match(src, /aria-label="Break the seal and open the letter"/, "the seal is a named button")
assert.match(src, /aria-label="Close the letter"/, "the close button is named")
assert.match(src, /role="status" aria-live="polite"/, "errors are announced")

// No words from the reference post.
const REFERENCE = [/hollin/i, /frost/i, /twelve days/i, /small gifts/i, /winter edit/i, /unlock/i, /15%/, /on the list/i, /check your inbox/i, /drag to turn/i, /double-click to reset/i, /scene view/i, /pop-up card/i, /newsletter reveal/i, /festive/i, /northpost/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "lifted from the reference: " + re)

// --- the opening, run for real ---------------------------------------------
const region = src.match(/\/\/ #region timeline\n([\s\S]*?)\/\/ #endregion/)
assert.ok(region, "timeline region present")
const js = stripTypeScriptTypes(region[1]).replace(/export /g, "")
const T = new Function(js + "\nreturn { END, FOLD_OPEN, pose, fold, lidTurn, layerTilt, cardWidth }")()

const at0 = T.pose(0)
const atEnd = T.pose(T.END)
for (const k of ["crack", "flap", "slide", "exit", "tip", "open", "stars", "copy", "chrome"]) {
  assert.equal(at0[k], 0, k + " starts at rest")
  assert.ok(Math.abs(atEnd[k] - 1) < 1e-9, k + " finishes by END")
}
at0.pop.forEach((v) => assert.equal(v, 0))
atEnd.pop.forEach((v) => assert.ok(Math.abs(v - 1) < 1e-9, "every layer stands by END"))

// Order: each beat starts after the one before it (staggered, never all at once).
const start = (k) => {
  for (let t = 0; t < T.END; t += 0.01) if ((k === "pop" ? T.pose(t).pop[0] : T.pose(t)[k]) > 0.001) return t
  return Infinity
}
const order = ["crack", "flap", "slide", "exit", "tip", "open", "pop", "stars", "copy", "chrome"].map(start)
for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1], "beat " + i + " starts after beat " + (i - 1))
// The flap is fully up before the card moves, and the envelope gone before the card is half open.
assert.ok(T.pose(1.0).flap > 0.99, "flap open before the card slides")
assert.ok(T.pose(2.9).exit > 0.99, "envelope out before the top half lifts")
assert.ok(T.pose(3.0).pop.every((v) => v === 0), "the town only stands once the top half is on its way up")

// Fold: shut at 0, open at FOLD_OPEN, never past. The top half lies on the
// lower half when shut (turned by FOLD_OPEN - 180) and stands upright when open.
assert.equal(T.fold(0), 180)
assert.equal(T.fold(1), T.FOLD_OPEN)
for (let o = 0; o <= 1; o += 0.05) assert.ok(T.fold(o) <= 180 && T.fold(o) >= T.FOLD_OPEN)
assert.equal(T.lidTurn(T.fold(0)), T.FOLD_OPEN - 180)
assert.equal(T.lidTurn(T.fold(1)), 0)

// A layer at k = 0 lies along the lower half: rotating "up" by its tilt gives the half's direction.
for (const phi of [180, 120, 60, T.FOLD_OPEN]) {
  const a = (T.layerTilt(phi, 0) * Math.PI) / 180
  const up = [-Math.cos(a), -Math.sin(a)] // rotateX of (0,-1,0): (y, z)
  const half = [Math.cos((phi * Math.PI) / 180), Math.sin((phi * Math.PI) / 180)]
  assert.ok(Math.abs(up[0] - half[0]) < 1e-9 && Math.abs(up[1] - half[1]) < 1e-9, "flat layer follows the half at " + phi)
  assert.equal(T.layerTilt(phi, 1) === 0 || Object.is(T.layerTilt(phi, 1), -0), true, "standing layer is upright")
}

// The open card (about 1.12 card widths tall, with perspective) fits every audited frame.
for (const [cw, ch] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [1342, 663]]) {
  const fh = Math.min(ch, 900)
  const W = T.cardWidth(cw, fh)
  assert.ok(W * 1.12 < fh * 0.72, "open card fits " + cw + "x" + fh)
  assert.ok(W < cw - 32, "card clears the side gutters at " + cw)
}

console.log(slug + ": ok")
