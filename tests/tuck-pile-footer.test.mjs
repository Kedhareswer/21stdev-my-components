// Install-safety and pile checks for components/tuck-pile-footer.
// Run: node tests/tuck-pile-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "tuck-pile-footer"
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
assert.match(demo, /from "@\/components\/ui\/tuck-pile-footer"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function TuckPileFooter\(/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /new (Map|Set)</, "no generic constructor type arguments")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /minHeight: height, background: "#141414", color: "#f2f1ee"/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.match(src, /<img [^>]*style=\{\{ maxWidth: "none"/, "Preflight cannot shrink the photos")
assert.match(src, /<img [^>]*width=\{\d+\} height=\{\d+\}/, "photos have explicit width and height")

// no reference identifiers or lifted copy
const REFERENCE = [/signif/i, /eggs/i, /at anytime/i, /torrinha/i, /porto/i, /marralhinha/i, /bounce ideas/i, /togetherness/i, /think\. design/i, /develop\. launch/i, /handbook/i, /playbook/i, /mission and values/i, /careers/i, /arestov/i, /welovewebdesign/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "reference copy or identifier: " + re)
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /Client 1/, "Client placeholders")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^\d+%$/.test(sel)) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".tpf-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 40, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.tpf-root\{[^}]*box-sizing:border-box[^}]*width:100%/, "root itself is border-box and states its width")
assert.match(flat, /\.tpf-img\{[^}]*max-width:none/, "img rule guards Preflight too")
assert.match(flat, /\.tpf-stage\{[^}]*clip-path:inset\(-200vh -200vw 0 -200vw\)/, "cards are clipped only at the divider")
assert.match(flat, /\.tpf-card\.is-up\{z-index:30;/, "a raised card is on top")
assert.match(flat, /\.tpf-card\.is-settling\{z-index:20\}/, "a dropping card keeps a raised layer")
assert.match(flat, /\.tpf-card\.is-up\{[^}]*rotate\(calc\(var\(--lr\) \* 1deg \+ var\(--tilt,0deg\)\)\)/, "raised card restates translate and rotate together (rule E)")
assert.match(flat, /transition:transform \.62s cubic-bezier/, "eased lift, not snappy")
assert.match(flat, /prefers-reduced-motion: reduce\)\{[^}]*\.tpf-card[^}]*transition:none!important/, "reduced motion stops transitions")
assert.match(src, /prefers-reduced-motion: reduce\)"\)\.matches/, "reduced motion skips the arrival")
assert.match(flat, /:focus-visible \.tpf-face\{outline:2px solid/, "keyboard focus ring on cards")
assert.match(flat, /\.tpf-a:focus-visible\{outline:2px solid/, "keyboard focus ring on links")
assert.match(src, /IntersectionObserver/, "builds in when scrolled into view")
assert.match(src, /tabIndex=\{noteUp \? 0 : -1\}/, "sticker is only tabbable while uncovered")
assert.match(src, /aria-pressed=\{pinned === i\}/, "pin state is announced")
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- the pile, as shipped ----------
const start = src.indexOf("// #region pile")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { PILE, ASPECT, leanFor, nextPin } = R
assert.equal(PILE.length, 6, "six cards, like the reference")
assert.deepEqual(PILE.map((c) => c.kind), ["photo", "photo", "note", "sketch", "photo", "photo"], "pile order")
assert.ok(flat.includes("height:calc(var(--cw) * " + ASPECT + ")"), "CSS card height matches ASPECT")
for (const c of PILE) {
  for (const k of ["cx", "ncx"]) assert.ok(c[k] > 0.1 && c[k] < 0.9, c.id + " " + k + " inside the stage")
  assert.ok(c.lift > c.rest + 0.5 && c.nlift > c.nrest + 0.5, c.id + " lifts clearly out of the pile")
  assert.ok(c.rest > 0.3 && c.rest < 1.1, c.id + " shows some of itself at rest, never all")
  assert.ok(Math.abs(c.lr) < Math.abs(c.rr) || Math.abs(c.lr) <= 6 || c.id === "toast", c.id + " straightens (or stays near upright) when lifted")
}
const cxs = PILE.map((c) => c.cx)
assert.deepEqual([...cxs].sort((a, b) => a - b), cxs, "cards run left to right")
assert.ok(new Set(PILE.map((c) => c.z)).size === PILE.length, "every card has its own layer")
assert.equal(PILE.find((c) => c.id === "sketch").z > PILE.find((c) => c.id === "hug").z, true, "sketch overlaps the hug print, as in the reference")
// lean is bounded and symmetric
assert.deepEqual(leanFor(0, 200), { tilt: 0, shift: 0 })
assert.ok(Math.abs(leanFor(5, 200).tilt - 2.4) < 1e-9 && Math.abs(leanFor(-5, 200).tilt + 2.4) < 1e-9, "tilt clamps at 2.4 deg")
assert.ok(leanFor(1, 200).shift <= 7.01, "shift stays a few px")
// pin toggles
assert.equal(nextPin(null, 2), 2)
assert.equal(nextPin(2, 2), null)
assert.equal(nextPin(2, 4), 4)
console.log("tuck-pile-footer: all checks passed")
