// Install-safety and lettering checks for components/marker-wordmark-footer.
// Run: node tests/marker-wordmark-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "marker-wordmark-footer"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/marker-wordmark-footer"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function MarkerWordmarkFooter\(/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /minHeight: height, background: BG, color: INK/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.doesNotMatch(src + demo, /magic|people|framer/i, "no reference wordmark or third-party identifiers")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^\d+%$/.test(sel)) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".mwf-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 30, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.mwf-root\{[^}]*width:100%[^}]*\}/, "root states its width")
assert.match(flat, /\.mwf-root\{[^}]*box-sizing:border-box/, "root itself is border-box")
assert.match(flat, /\.mwf-svg\{[^}]*max-width:none/, "Preflight cannot shrink the wordmark")
assert.match(flat, /prefers-reduced-motion: reduce\)\{[^@]*\.mwf-dr\{stroke-dashoffset:0;transition:none\}/, "reduced motion draws the wordmark at once")
assert.match(src, /if \(reduce\.matches \|\| raf\.current\) return/, "reduced motion stops the springs")
assert.match(flat, /:focus-visible\{outline:2px solid/, "keyboard focus ring")
assert.match(src, /className="mwf-dr"[^>]*pathLength=\{1\}/, "write-on strokes are matched by class, not by [pathLength]")
assert.doesNotMatch(src, /vector-effect/, "no non-scaling stroke on drawn paths")
assert.match(src, /role="status"/, "copy confirmation is announced")
assert.match(src, /IntersectionObserver/, "builds in when scrolled into view")
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- lettering and springs, as shipped ----------
const start = src.indexOf("// #region lettering")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { GLYPHS, layoutLines, WIDE, NARROW, springStep } = R
for (const ch of "kedharswer") assert.ok(GLYPHS[ch], "glyph " + ch)
const wide = layoutLines(WIDE)
assert.equal(wide.letters.map((l) => l.ch).join(""), "kedhareswer", "wide spells the name")
assert.equal(layoutLines(NARROW).letters.map((l) => l.ch).join(""), "kedhareswer", "narrow spells the name")
const aspect = wide.vb.w / wide.vb.h
assert.ok(aspect > 1.9, "wide wordmark is wide enough to span the footer, aspect " + aspect.toFixed(2))
const rots = wide.letters.map((l) => l.r)
assert.ok(new Set(rots.map(Math.sign)).size === 2 && rots.every((r) => Math.abs(r) >= 5), "every letter is tilted, both ways")
assert.ok(wide.letters.every((l) => l.strokes.length >= 1 && l.strokes.every((d) => d.startsWith("M"))), "glyphs split into drawable strokes")
// a spring released from an offset settles without running away
const s = { p: 120, v: 0 }
let peak = 0
for (let t = 0; t < 3; t += 1 / 60) { springStep(s, 0, 70, 2 * Math.sqrt(70) * 0.62, 1 / 60); peak = Math.max(peak, -s.p) }
assert.ok(Math.abs(s.p) < 0.5, "spring settles home, at " + s.p.toFixed(2))
assert.ok(peak > 1 && peak < 30, "a small, soft overshoot, not a snap: " + peak.toFixed(1))
console.log("marker-wordmark-footer: all checks passed")
