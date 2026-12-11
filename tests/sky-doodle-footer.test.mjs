// Install-safety and doodle checks for components/sky-doodle-footer.
// Run: node tests/sky-doodle-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "sky-doodle-footer"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/sky-doodle-footer"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function SkyDoodleFooter\(/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /new (Map|Set)</, "no generic constructor type arguments")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /minHeight: height, background: "#3c8eb1", color: "#f4ead3"/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.match(src, /<img[\s\S]*?style=\{\{ maxWidth: "none" \}\}/, "Preflight cannot shrink the illustration")
assert.match(src, /width=\{1536\}\s+height=\{1024\}/, "illustration has explicit width and height")
assert.match(src, /https:\/\/kedhar-components\.pages\.dev\//, "art loads from the components site")
assert.match(src, /sky-doodle-footer\/plate\.webp/, "plate path")

// no reference identifiers or lifted copy
const REFERENCE = [/look up/i, /stay curious/i, /wonder/i, /companionship/i, /quiet kind of courage/i, /read the latest/i, /field notes/i, /somewhere beautiful/i, /worth remembering/i, /the sky isn't the limit/i, /keep going/i, /stories/i, /journal/i, /moments/i, /framer/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "reference copy or identifier: " + re)
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /Client 1/, "Client placeholders")
assert.match(src, /Project 01/, "Project placeholders")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^(from|to|\d+%)$/.test(sel)) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".sdf-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 40, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.sdf-root\{[^}]*box-sizing:border-box[^}]*width:100%/, "root itself is border-box and states its width")
assert.match(flat, /\.sdf-art\{[^}]*max-width:none/, "img rule guards Preflight too")
assert.match(flat, /mask-image:linear-gradient\(to right,transparent,#000 22%\)/, "plate's left edge feathers into the sky")
assert.match(flat, /\.sdf-tab\{[^}]*z-index:3/, "the tab sits in front of the ridge")
assert.match(flat, /\.sdf-root:not\(\.is-in\) \.sdf-tab\{transform:translateY\(105%\)\}/, "the tab rises from below the edge")
assert.match(flat, /\.sdf-scene\{[^}]*pointer-events:none/, "the illustration never eats clicks")
assert.match(flat, /prefers-reduced-motion: reduce\)\{[^}]*\.sdf-dd path[^}]*transition:none!important/, "reduced motion stops the doodle drawing")
assert.match(src, /prefers-reduced-motion: reduce\)"\)\.matches/, "reduced motion skips the build-in")
assert.match(flat, /\.sdf-cta:focus-visible\{outline:2px solid/, "focus ring on the CTA")
assert.match(flat, /\.sdf-link:focus-visible\{outline:2px solid/, "focus ring on cell links")
assert.match(src, /IntersectionObserver/, "builds in when scrolled into view")
// computed font sizes: big line, script, 13px labels, 13.5px mono. At most 4.
const sizes = new Set([...flat.matchAll(/font-size:([^;}]+)/g)].map((m) => m[1]))
assert.ok(sizes.size <= 4, "at most 4 font sizes, saw " + [...sizes].join(" | "))
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")
assert.ok(existsSync(new URL("../dev/public/" + slug + "/plate.webp", import.meta.url)), "plate is in dev/public for the deploy")
assert.ok(existsSync(new URL("../dev/public/" + slug + "/plate-960.webp", import.meta.url)), "small plate is in dev/public for the deploy")

// ---------- the doodle timing, as shipped ----------
const start = src.indexOf("// #region doodle")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { activeDoodle, REST, QUOTE, ERASE, DRAW, STROKE_GAP } = R
assert.equal(activeDoodle(null, null), REST, "rests when nothing is active")
assert.equal(activeDoodle(1, null), 1, "pointer picks the doodle")
assert.equal(activeDoodle(1, 2), 2, "keyboard focus wins")
assert.equal(activeDoodle(null, QUOTE), QUOTE)
assert.equal(activeDoodle(null, null, 2), 2, "touch cycle shows through when nothing is active")
assert.equal(activeDoodle(1, null, 2), 1, "a real hover wins over the cycle")
const seen = []; let k = REST; for (let n = 0; n < 5; n++) { k = R.nextIdle(k); seen.push(k) }
assert.deepEqual(seen, [0, 1, 2, 3, 4], "cycle visits every cell doodle, then rests")
assert.ok(R.CYCLE * 1000 > (ERASE + DRAW) * 1000 + 3 * STROKE_GAP * 1000 + 1000, "each doodle stays drawn for over a second")
assert.match(src, /matchMedia\("\(hover: none\)"\)/, "cycle runs only where hover is impossible")
// the CSS times are the exported ones (erase first, draw after it, per-stroke stagger)
assert.ok(flat.includes("transition:stroke-dashoffset " + ERASE + "s"), "erase time matches ERASE")
assert.ok(flat.includes("stroke-dashoffset " + DRAW + "s"), "draw time matches DRAW")
assert.ok(flat.includes("transition-delay:calc(" + ERASE + "s + var(--k) * " + STROKE_GAP * 1000 + "ms)"), "draw waits for the erase, then staggers strokes")
// every doodle is distinct and has 3+ strokes
const dd = src.slice(src.indexOf("const DOODLES"), src.indexOf("const CSS"))
const groups = dd.split(/\n  \/\/ \d/).slice(1)
assert.equal(groups.length, 5, "four cell doodles and one resting doodle")
for (const g of groups) assert.ok((g.match(/"M/g) || []).length >= 3, "each doodle has at least three strokes")
// doodle content stays above y 190 of the 260 viewBox (clears the dog's ears)
for (const m of dd.matchAll(/"(M[^"]+)"/g)) {
  const ys = [...m[1].matchAll(/-?\d+(?:\.\d+)?\s+(-?\d+(?:\.\d+)?)/g)].map((n) => +n[1])
  for (const y of ys) assert.ok(y <= 190 && y >= 0, "doodle y in range: " + y)
}
console.log("sky-doodle-footer: all checks passed")
