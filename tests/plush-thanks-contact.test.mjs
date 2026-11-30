// Install-safety, layout and logic checks for components/plush-thanks-contact.
// Run: node tests/plush-thanks-contact.test.mjs
//
// The pointer maths lives in the one published .tsx between `// #region logic` and
// `// #endregion`; the test lifts that region out, strips the types and runs it.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "plush-thanks-contact"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...(src + "\n" + demo).matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
for (const i of imports) {
  if (i === "@/components/ui/" + slug) continue
  assert.ok(pkg.dependencies[i.split("/")[0]], "undeclared import: " + i)
}
assert.deepEqual(imports.filter((i) => !i.startsWith("@/")), ["react"], "only React is imported")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.match(demo, /from "@\/components\/ui\/plush-thanks-contact"/, "demo imports the installed path")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default PlushThanksContact/, "default export")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full anywhere")
assert.ok(!/use(Ref|State|Memo|Callback|Reducer|Context)</.test(src + demo), "no generic hook type arguments (they hang the 21st CLI)")
assert.ok(Buffer.byteLength(src) < 200_000, "component under 200 kB, " + Buffer.byteLength(src))
assert.ok(Buffer.byteLength(demo) < 200_000, "demo under 21st's 200 kB limit")
assert.deepEqual([...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0]), [], "fetches nothing (21st's capture sandbox blocks other origins)")
assert.doesNotMatch(src + demo, /@[a-z0-9.-]+\.(com|net|org|in)\b/i, "no real e-mail address in the shipped files")

// explicit height prop with a definite default, and the demo passes a pixel height
assert.match(src, /height\?: number \| string/, "height prop")
assert.match(src, /height = "100svh"/, "definite default height")
assert.match(src, /height: typeof height === "number" \? height \+ "px" : height/, "height lands on the root")
assert.match(demo, /height=\{\d+\}/, "demo gives a pixel height (100svh renders too tall in 21st's preview)")

// ---------- the scoped CSS string ----------
const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
const flat = css.replace(/\/\/[^\n]*\n/g, "").replace(/"\s*\+\s*\n\s*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^\d+%|^from|^to/.test(sel)) continue
  rules++
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".ptc-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 40, "the scope check saw real rules, saw " + rules)
assert.match(flat, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
const rm = flat.slice(flat.indexOf("@media (prefers-reduced-motion:reduce){"))
assert.match(rm, /\.ptc-bob,\.ptc-lid,\.ptc-boing \.ptc-img\{animation:none\}/, "reduced motion: no bobbing, blinking or boing")
assert.match(rm, /\.ptc-p\{transform:none\}/, "reduced motion: no parallax")
assert.match(rm, /\.ptc-on \.ptc-f\{transition:opacity \.2s linear \.16s\}/, "reduced motion: plush fades in only after the flat letter is gone")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "JS reads reduced motion (parallax off)")

const rule = (sel) => { const at = flat.indexOf(sel + "{"); return at < 0 ? "" : flat.slice(at, flat.indexOf("}", at) + 1) }
assert.match(rule(".ptc-root"), /width:100%/, "root claims the full width inside 21st's flex wrapper")
assert.match(rule(".ptc-root"), /container-type:size/, "root is a size container (its height comes from the prop)")
assert.ok(!/(^|[;{])height/.test(rule(".ptc-root").replace("container-type", "")), "the root's height comes from the prop, not CSS")
// every absolutely positioned image escapes Preflight's img{max-width:100%}
assert.match(rule(".ptc-img"), /max-width:none/, "plush images escape Preflight's max-width")
assert.ok((src.match(/<img\s/g) || []).length === 1 && /<img\s+className="ptc-img"/.test(src), "the one <img> uses .ptc-img")
assert.match(src, /className="ptc-img"\s+src=\{a\.src\}\s+width=\{a\.w\}\s+height=\{a\.h\}/, "images carry explicit width/height")
// own palette: colours come from variables the root sets on itself, never the host's tokens or Tailwind colour classes
assert.doesNotMatch(src, /var\(--color-/, "no host tokens")
assert.doesNotMatch(src, /\b(text|bg|border)-(foreground|background|primary|muted)/, "no host colour utilities")
for (const v of ["--ptc-bg", "--ptc-ink", "--ptc-ink-hi", "--ptc-mute", "--ptc-dot"]) assert.ok(src.includes('"' + v + '": "'), "root sets " + v)
assert.match(rule(".ptc-root"), /color:var\(--ptc-ink\)/, "root sets its own text colour")

// ---------- per-letter hover ----------
const letters = [...src.matchAll(/\{ ch: "(.)", art: "([a-z-]+|[A-Z])", r: (-?\d+) \}/g)].map((m) => m[1]).join("")
assert.equal(letters, "THANKS!", "every letter of the word is its own piece")
assert.match(src, /onPointerEnter=\{enter\(i\)\}/, "each letter listens for its own hover")
assert.match(src, /onPointerLeave=\{leave\(i\)\}/, "and its own leave")
assert.match(src, /className=\{"ptc-ch" \+ \(mask & \(1 << i\) \? " ptc-on" : ""\)\}/, "only the hovered letter turns plush")
assert.match(src, /timers\.current\[i\] = window\.setTimeout\(\(\) => setOwn\(\(m\) => withLetter\(m, i, false\)\), linger\)/, "it settles back to flat after `linger`")
assert.match(src, /linger = 900/, "linger default")
assert.match(flat, /\.ptc-on>\.ptc-ink\{opacity:0;/, "plush letter: its flat glyph leaves")
assert.match(src, /"\.ptc-on \.ptc-f," \+ onRules\(\(i\) => "\.ptc-l" \+ i \+ " \.ptc-for" \+ i \+ " \.ptc-f"/, "plush letter (and its loose prop) arrives")
assert.match(flat, /\.ptc-pl\{position:absolute;left:50%;top:\.49em;/, "plush twin is centred on its glyph")
assert.match(src, /role="button"/, "the word is a keyboard control")
assert.match(src, /aria-pressed=\{mask === ALL\}/, "and says whether it is all plush")
assert.match(src, /e\.key === "Enter" \|\| e\.key === " "/, "Enter / Space toggles every letter")
assert.match(src, /if \(e\.pointerType !== "touch"\) set\(i, true\)/, "touch doesn't fake hover")
assert.match(src, /if \(!\(own & \(1 << i\)\)\) set\(i, true\)/, "a tap puffs a flat letter")
assert.match(src, /new IntersectionObserver/, "pauses off screen")
// stagger: plush enters only after its flat glyph is gone; the glyph returns only after the plush has gone
const ex = flat.match(/\.ptc-on>\.ptc-ink\{[^}]*transition:opacity ([\d.]+)s ease-in,transform ([\d.]+)s ease-in\}/)
const exit = Math.max(+ex[1], +ex[2])
const enterDelay = +flat.match(/transition:opacity \.22s ease-out var\(--d,([\d.]+)s\)/)[1]
assert.ok(enterDelay >= exit, "plush enters after its glyph has gone (" + enterDelay + " >= " + exit + ")")
const back = +flat.match(/\.ptc-ink\{[^}]*transition:opacity \.3s ease-out ([\d.]+)s/)[1]
const out = flat.match(/\.ptc-f\{[^}]*transition:opacity ([\d.]+)s [^}]*?var\(--o,0s\),transform ([\d.]+)s/)
assert.ok(back >= Math.max(+out[1], +out[2]), "glyph returns after the plush has gone")
// parallax only on the loose props, never on a letter's plush (it would be measured in the letter's huge em)
assert.ok(!/className=\{"ptc-pl ptc-p/.test(src), "letter plush stays on its glyph")

// ---------- art ----------
const art = [...src.matchAll(/"([a-z-]+|[A-Z])": \{ w: (\d+), h: (\d+), src: "data:image\/webp;base64,([A-Za-z0-9+/=]+)" \}/g)]
assert.deepEqual(art.map((m) => m[1]).sort(), ["A", "H", "K", "N", "S", "T", "bang-bar", "bang-dot", "bolt", "cursor", "plus", "star-blue", "star-lilac"].sort(), "every plush piece is inline")
for (const m of art) {
  const buf = Buffer.from(m[4], "base64")
  assert.equal(buf.toString("latin1", 0, 4), "RIFF", m[1] + " is RIFF")
  assert.equal(buf.toString("latin1", 8, 12), "WEBP", m[1] + " is WebP")
  assert.ok(buf.includes(Buffer.from("ALPH")) || buf.includes(Buffer.from("VP8L")), m[1] + " carries alpha")
}
assert.doesNotMatch(src, /new THREE|Geometry\(/, "no primitive meshes stand in for the plush")

// ---------- logic, as shipped ----------
const start = src.indexOf("// #region logic")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "logic region markers")
const L = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
let o = L.pupilOffset(0, 0, 1000, 0, 1)
assert.deepEqual([+o.x.toFixed(3), +o.y.toFixed(3)], [1, 0], "far pointer: full reach toward it")
o = L.pupilOffset(0, 0, 0, 130, 1)
assert.deepEqual([+o.x.toFixed(3), +o.y.toFixed(3)], [0, 0.5], "near pointer: eases in")
assert.deepEqual(L.pupilOffset(5, 5, 5, 5, 1), { x: 0, y: 0 }, "on the eye: centred, no NaN")
assert.equal(L.approach(0, 1, 0), 0, "no time, no move")
assert.ok(Math.abs(L.approach(0, 1, 10) - 1) < 1e-9, "long time, arrives")
assert.ok(Math.abs(L.approach(0, 1, 0.1) - L.approach(L.approach(0, 1, 0.05), 1, 0.05)) < 1e-12, "frame-rate independent")
assert.deepEqual(L.pointerNorm(50, 25, { left: 0, top: 0, width: 100, height: 50 }), { x: 0, y: 0 }, "centre is 0,0")
assert.deepEqual(L.pointerNorm(-500, 900, { left: 0, top: 0, width: 100, height: 50 }), { x: -1, y: 1 }, "clamped")
assert.equal(L.withLetter(0, 2, true), 4, "puff the A")
assert.equal(L.withLetter(0b111, 1, false), 0b101, "flatten the H only")
assert.equal(L.letterClasses(0b1000101, 7), "ptc-l0 ptc-l2 ptc-l6", "root classes for plush letters")
assert.equal(L.letterClasses(0, 7), "", "none when all flat")

console.log("plush-thanks-contact: ok")
