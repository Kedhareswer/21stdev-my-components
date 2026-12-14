// Install-safety, copy and geometry checks for components/pop-burst-crt-hero.
// Run: node tests/pop-burst-crt-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "pop-burst-crt-hero"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demos = ["demo.tsx", "demo-compact.tsx", "demo-full.tsx"].map((f) => readFileSync(new URL(f, dir), "utf8"))
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-compact.tsx", "demo-full.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual([...new Set(imports)], ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
for (const d of demos) assert.match(d, /from "@\/components\/ui\/pop-burst-crt-hero"/, "demo imports the installed path")
assert.match(demos[0], /height="720px"/, "main demo has a px height")
assert.match(demos[1], /height="420px"/, "compact demo fits 21st's preview frame")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function PopBurstCrtHero\(/, "default export")
assert.doesNotMatch(src + demos.join(""), /\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /text-foreground|bg-foreground/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /style=\{\{ height, background: "#121110", color: "#fffaf0", \.\.\.style \}\}/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.doesNotMatch(src, /<img /, "photos go through SVG <image>, never <img> (Preflight)")
assert.match(src, /export const IMG = "https:\/\/kedhar-components\.pages\.dev\/pop-burst-crt-hero\/"/, "photos come from the deployed site")
for (const f of ["computer.webp", "desk.webp"]) {
  assert.ok(src.includes('IMG + "' + f + '"'), "uses " + f)
  assert.ok(existsSync(new URL("../dev/public/pop-burst-crt-hero/" + f, import.meta.url)), f + " is in dev/public for the deploy")
}
assert.doesNotMatch(src, /sessionStorage|localStorage/, "the intro is never skipped by storage")

// no reference identifiers or lifted copy
const REFERENCE = [/why\s*so/i, /serious/i, /不正经/, /制造/, /季度/, /案例/, /海报/, /2022/, /joker/i, /pinterest/i, /pinimg/i, /lijinxuan/i, /zhengjianpei/i, /poster edition/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demos.join("") + readme, re, "reference copy or identifier: " + re)
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /href=\{"mailto:" \+ email\}/, "the one CTA mails him")
assert.equal((src.match(/<a /g) || []).length, 1, "one link: the CTA")
assert.equal((src.match(/<h1 /g) || []).length, 1, "one headline")
assert.match(src, /Client 1/, "Client placeholders")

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
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".pb-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 40, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.pb-root\{position:relative;box-sizing:border-box;width:100%;[^}]*container-type:size/, "root is border-box, states its width, and is the size container")
assert.match(flat, /\.pb-scene svg\{[^}]*max-width:none/, "Preflight cannot shrink the drawings")
assert.match(flat, /\.pb-lay\{opacity:0\}/, "burst layers start hidden and stay mounted across pops")
assert.match(flat, /\.pb-l\{[^}]*translate:0 var\(--wy,-118%\)/, "letters wait above the masthead until the intro drops them")
assert.match(flat, /@container \(max-height: 520px\) and \(max-width: 759px\)\{\.pb-mast\{padding-top:60px\}\}/, "21st's top-left controls stay clear")
assert.doesNotMatch(src, /pb-mark|pb-cap|pb-c1/, "hero check 1: no badge, no chips, no name cell repeating the wordmark")
assert.match(flat, /prefers-reduced-motion: reduce/, "reduced motion CSS")
assert.doesNotMatch(src, /<animate/, "no SMIL: every motion goes through the loop, which honours reduced motion")
assert.match(src, /if \(ch === " " && !typedRef\.current\) return/, "Space keeps scrolling the host page until you write")
assert.match(src, /INPUT\|TEXTAREA\|SELECT\|A\|BUTTON/, "keys on the link or a button are left alone")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/, "reduced motion is read")
assert.match(src, /key=\{li\} className="pb-lay"/, "layers are not keyed by seed (a remount would paint an empty frame)")
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- geometry, as shipped ----------
const region = (name) => {
  const s = src.indexOf("// #region " + name)
  const e = src.indexOf("// #endregion", s)
  assert.ok(s > -1 && e > s, "region " + name)
  return src.slice(s, e)
}
// the marker region uses the burst region's rounding helper, so they load as one module
const B = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(region("burst") + "\n" + region("marker"))))
const M = B

// bursts are deterministic per seed, and differ between seeds
const a1 = B.makeBurst(1440, 660, 720, 300, 250, 3)
const a2 = B.makeBurst(1440, 660, 720, 300, 250, 3)
const a3 = B.makeBurst(1440, 660, 720, 300, 250, 4)
assert.deepEqual(a1, a2, "same seed, same burst")
assert.notDeepEqual(a1.layers, a3.layers, "a pop draws a new burst")
assert.notEqual(a1.field, a3.field, "and moves to the next colour set")
assert.equal(a1.layers.length, 6, "six layers")
for (const L of a1.layers) for (const s of L) assert.ok(!/NaN|Infinity/.test(s.d), "finite paths")
for (let s = -3; s < 12; s++) assert.ok(B.makeBurst(800, 500, 400, 250, 120, s).field, "any seed maps to a palette")

// the screen sits inside the scene and the computer is centred, at every frame shape
for (const [w, h, m] of [[1440, 660, 240], [390, 724, 120], [674, 250, 170], [1920, 810, 270]]) {
  const g = B.layoutScene(w, h, m)
  assert.ok(Math.abs(g.crtLeft + 492 * g.k - w / 2) < 0.01, "monitor centred (the keyboard runs off to the right)")
  assert.ok(g.screen.x >= 0 && g.screen.x + g.screen.w <= w, "screen inside the width")
  assert.ok(g.screen.y >= m && g.screen.y + g.screen.h <= m + h, "screen inside the scene")
  assert.ok(g.crtTop + g.crtH * 0.93 <= h + 0.01, "like the reference, only the keyboard's front runs off the bottom")
}

// the intro runs in order: power on, count, pull in, burst, name
const I0 = B.introAt(0), Iend = B.introAt(10)
assert.equal(I0.pull, 0)
assert.equal(Iend.pull, 1)
assert.equal(Iend.count, 1)
assert.ok(B.introAt(B.INTRO.on + B.INTRO.count + 0.01).pull < 0.01, "the field pulls in only after the count")
assert.ok(B.introAt(B.INTRO.on + B.INTRO.count + B.INTRO.pull * 0.69).burst < 0, "the burst waits for the pull")

// every note fits the screen, and every character in the notes is in the alphabet
for (const [i, n] of M.NOTES.entries()) {
  for (const ch of n.lines.join("").toUpperCase()) assert.ok(ch === " " || M.GLYPHS[ch], "glyph for " + ch)
  const placed = M.placeNote(n.lines, i + 1, true)
  for (const l of placed) {
    assert.ok(l.x + l.width * l.k <= 238, "note line fits the screen width")
    assert.ok(l.y + l.k * 10 <= 200, "note line fits the screen height")
  }
  assert.ok(placed[0].x + placed[0].width * placed[0].k <= 186, "line 1 stops short of the doodle")
}
assert.equal(M.DOODLES.length, 4, "four doodles")
console.log("pop-burst-crt-hero: all checks passed")
