// Install-safety and reel checks for components/trick-ticket-flip.
// Run: node tests/trick-ticket-flip.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "trick-ticket-flip"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const compact = readFileSync(new URL("demo-compact.tsx", dir), "utf8")
assert.match(compact, /from "@\/components\/ui\/trick-ticket-flip"/, "compact demo imports the installed path")
assert.match(compact, /height="420px"/, "compact demo fits 21st's 674x420 preview frame")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/trick-ticket-flip"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function TrickTicketFlip\(/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /"--color-background": "#12151c"/, "root sets its own palette tokens")
assert.match(src, /height,\n\s+background: "var\(--color-background\)",\n\s+color: "var\(--color-foreground\)"/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.doesNotMatch(src, /<img|https:\/\/kedhar-components/, "no image files: every scene is inline SVG")
for (const m of src.matchAll(/<svg className="ttf-(win|bars|noise)"[^>]*>/g)) assert.match(m[0], /maxWidth: "none"/, "Preflight cannot shrink " + m[1])
assert.match(src, /className="ttf-win" viewBox="0 0 320 210" preserveAspectRatio="none" width=\{320\} height=\{210\}/, "window art has explicit size and fills its box")
assert.match(src, /useId\(\)\.replace\(/, "SVG ids are per instance and url()-safe")

// no reference copy or identifiers; his own copy instead
const REFERENCE = [/trick or treat/i, /\btrick\b(?!-ticket|Ticket| Ticket|-flip)/, /\btreat\b/i, /halloween"/i, /2026 ?- ?10 ?- ?31/, /shirota/i, /pixlpin/i, /pinterest/i, /framer/i]
for (const re of REFERENCE) assert.doesNotMatch(src.replace(/TrickTicketFlip|trick-ticket-flip|Trick Ticket Flip/g, "") + demo.replace(/TrickTicketFlip|trick-ticket-flip/g, ""), re, "reference copy or identifier: " + re)
assert.doesNotMatch(readme, /shirota|pixlpin|pinterest|framer/i, "README names no source")
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /"Client 1", "Client 2", "Client 3"/, "Client placeholders")
assert.match(src, /Project \{num\}/, "Project placeholders")

// CSS string: scoped, no backticks / ${ / @import
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS")) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".ttf-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 40, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.ttf-root\{[^}]*box-sizing:border-box[^}]*width:100%[^}]*container:ttf\/size/, "root is border-box, full width, a size container")
assert.match(flat, /\.ttf-win\{[^}]*max-width:none/, "window rule guards Preflight too")
assert.match(flat, /\.ttf-ticket\{[^}]*aspect-ratio:100\/39[^}]*container-type:inline-size/, "ticket sizes its insides in its own cqw")
assert.match(flat, /@container ttf \(max-width: 640px\)\{\.ttf-frame,\.ttf-grid\{--fw:118cqw\}/, "narrow screens get a full-width ticket, not a rotated one")
assert.match(flat, /\.ttf-link:focus-visible \.ttf-ticket\{outline:2px solid/, "focus ring on the ticket link")
assert.match(flat, /\.ttf-lock\{[^}]*padding-block:\.24em;line-height:\.84/, "tight lockup leading, box padded to hold its glyphs")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "reduced motion is read")
assert.match(src, /if \(mq\.matches\) \{[\s\S]*?setFrame\(\{ index: 0, sub: 0 \}\)/, "reduced motion holds one still ticket")
assert.match(src, /if \(!visible \|\| document\.hidden\) return/, "pauses off screen and in hidden tabs")
assert.match(src, /IntersectionObserver/, "watches whether it is on screen")
assert.match(src, /if \(!hover\.current\) t = /, "hover holds the reel")
assert.match(src, /e\.pointerType !== "mouse"/, "only a mouse pauses it; touch keeps the reel running")

// media
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- the reel, as shipped ----------
const start = src.indexOf("// #region clock")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "region markers")
const R = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { frameAt, poseAt } = R
// hard cuts every interval, two sub-frames each, seven tickets then back to the first
const seq = []
for (let f = 0; f < 15; f++) { const x = frameAt(f * 0.1 + 0.05, 0.2, 7); seq.push(x.index + "." + x.sub) }
assert.deepEqual(seq, ["0.0", "0.1", "1.0", "1.1", "2.0", "2.1", "3.0", "3.1", "4.0", "4.1", "5.0", "5.1", "6.0", "6.1", "0.0"], "7 tickets x 2 sub-frames, then loops")
assert.equal(frameAt(0.2, 0.2, 7).index, 1, "cut lands exactly on the beat")
// sway: one swing per reel, mirror-symmetric like the reference (frame f matches frame 13 - f), peak mid-reel
const P = 1.4
for (let f = 0; f < 7; f++) {
  const a = poseAt(f * 0.1 + 0.05, P), b = poseAt((13 - f) * 0.1 + 0.05, P)
  for (const k of ["x", "y", "ry", "rz", "sheen"]) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, "sway mirrors at frame " + f + " " + k)
}
assert.equal(poseAt(0.7, P).p, 1, "peak mid-reel")
assert.ok(Math.abs(poseAt(0, P).p) < 1e-12 && Math.abs(poseAt(P, P).p) < 1e-12, "the loop closes at the same pose")
// measured amplitudes: right side turns toward you 6.5 -> 14 deg, rolls -1.25 -> -1.95 deg, sheen slides right
assert.equal(poseAt(0, P).ry, -6.5)
assert.equal(poseAt(0.7, P).ry, -14)
assert.ok(Math.abs(poseAt(0.7, P).rz + 1.95) < 1e-9 && Math.abs(poseAt(0, P).rz + 1.25) < 1e-9, "roll")
assert.ok(poseAt(0.7, P).sheen > poseAt(0, P).sheen, "foil band travels with the turn")
assert.ok(poseAt(0.7, P).x > poseAt(0, P).x && poseAt(0.7, P).y > poseAt(0, P).y, "drifts right and down at the peak")

// stamp window: every edge bitten, a closed path
const sp = src.indexOf("export function stampPath"), se = src.indexOf("const STAMP")
const S = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(sp, se).replace("export function", "export function"))))
const d = S.stampPath(320, 210, 26, 17)
assert.equal((d.match(/A/g) || []).length, 2 * 25 + 2 * 16 + 4, "one bite per hole plus four corners")
assert.ok(d.startsWith("M") && d.endsWith("Z"), "closed outline")
console.log("trick-ticket-flip: all checks passed")
