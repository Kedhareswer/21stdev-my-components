// Install-safety checks for components/pixel-park-footer.
// Run: node tests/pixel-park-footer.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const SLUG = "pixel-park-footer"
const dir = new URL(`../components/${SLUG}/`, import.meta.url)
const read = (f) => readFileSync(new URL(f, dir), "utf8").replace(/\r\n/g, "\n")
const src = read(`${SLUG}.tsx`)
const region = (name) => {
  const a = src.indexOf(`// #region ${name}\n`)
  const b = src.indexOf(`// #endregion ${name}\n`)
  assert.ok(a > -1 && b > a, `region ${name} missing`)
  return src.slice(a, b)
}

/* ---------- nothing travels with it ---------- */

const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.doesNotMatch(src, /@import|@font-face|<link\b|fetch\(|new Image\(|<img\b/, "nothing loads at runtime")
assert.doesNotMatch(src, /https?:\/\//, "no external URLs: the park is painted in the file")
assert.ok(src.includes('height = "clamp(190px, 27vw, 400px)"'), "height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src, /url\(/, "no url() anywhere")
assert.doesNotMatch(src, /console\./, "no debug logging ships")
assert.doesNotMatch(src, /use(State|Ref|Memo|Callback|Context|LayoutEffect|Effect)<|Record<|Array<|Promise<|Partial<|RefObject</, "no <generics> for the 21st CLI tokenizer to choke on")
assert.ok(src.includes("prefers-reduced-motion:reduce"), "honours reduced motion in CSS")
assert.match(src, /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "and in JS (the cast stays painted in, still)")
assert.match(src, /const animate = !reduced/, "the animated cast only runs without reduced motion")
assert.match(src, /paintWinter\(W, H, seed \+ 3, !animate\)/, "reduced motion paints the crowd into the still frame")
assert.match(src, /new IntersectionObserver/, "the animation sleeps off screen")
assert.match(src, /cancelAnimationFrame\(raf\)/, "the frame loop is cancelled on unmount")
assert.match(src, /img\.data\.set\(r\.d\)/, "rasters go through createImageData, not a typed-array constructor")
assert.match(src, /<footer className=\{"ppf-root "/, "the root is a footer element")

const css = src.match(/const PPF_CSS = `([\s\S]*?)`/)
assert.ok(css, "CSS block present")
assert.doesNotMatch(css[1], /\$\{|`/, "no interpolation inside the CSS string")
for (const m of css[1].replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.,%\s]+)$/.test(sel)) continue
  for (const s of sel.split(/,(?![^(]*\))/)) assert.match(s.trim(), /^\.ppf-/, `selector escapes the component: ${s.trim()}`)
}
assert.doesNotMatch(css[1].match(/\.ppf-root\{[^}]*\}/)[0], /[^-]height:/, "the root has no height of its own")
assert.match(css[1], /\.ppf-svg\{[^}]*max-width:none/, "svgs are guarded against Preflight")
assert.match(css[1], /\.ppf-canvas\{[^}]*max-width:none[^}]*image-rendering:pixelated[^}]*pointer-events:none/, "canvases are guarded, crisp, and never swallow clicks")
assert.match(css[1], /\.ppf-root\{[^}]*overflow-x:clip/, "the root clips sideways without a scroll container")
assert.doesNotMatch(css[1], /\.ppf-root\{[^}]*overflow:hidden/, "overflow:hidden on the root would break sticky ancestors")
assert.match(css[1], /\.ppf-winter\{[^}]*overflow:hidden/, "the park clips its canvas")

// only the five semantic tokens are assumed from the host
const tokens = new Set([...src.matchAll(/var\((--color-[a-z-]+)/g)].map((m) => m[1]))
for (const t of tokens) assert.ok(["--color-background", "--color-foreground", "--color-muted-foreground", "--color-border", "--color-primary"].includes(t), "unexpected host token " + t)
assert.ok(tokens.size >= 4, "colours come from the host tokens")

/* ---------- it behaves like a footer ---------- */

assert.match(src, /<a key=\{l\.label \+ l\.href\} href=\{l\.href\}>/, "links are real anchors")
assert.match(src, /aria-label=\{s\.label \?\? s\.kind\}/, "icon-only social links are named")
assert.match(src, /<label className="ppf-sr" htmlFor=\{emailId\}>/, "the email field is labelled")
assert.match(src, /aria-invalid=\{subState === "error"\}/, "validation is announced")
assert.match(src, /role="status"/, "the result is announced")
assert.match(src, /if \(onSubscribe\) await onSubscribe\(email\.trim\(\)\)/, "onSubscribe is awaited")

/* ---------- the cast ---------- */

for (const who of ["pacer(", "starAt", "WK_POINT", "snowball fight", "dancers", "tag along", "a sled down", "a skater", "a snowman rolled", "crumbs for the ducks", "lamplighter", "the dog trots", "snowmen, scarves"]) {
  assert.ok(src.includes(who), "the cast is missing: " + who)
}
assert.match(src, /actors\.sort\(\(a, b\) => a\.fy - b\.fy\)/, "people are drawn back to front")

/* ---------- logic lifted out of the file and run ---------- */

const code = stripTypeScriptTypes(region("logic"))
const lib = new Function(code + "\nreturn { mulberry32, hash2, hexToRgb, rgbToHex, mixRgb, makeRaster, paintWinter, isEmail, SPRITES }")()
const { mulberry32, hash2, hexToRgb, rgbToHex, mixRgb, makeRaster, paintWinter, isEmail, SPRITES } = lib

for (const [name, rows] of Object.entries(SPRITES)) assert.ok(rows.length && rows.every((r) => r.length === rows[0].length), "sprite " + name + " is rectangular")
for (const k of ["walker", "kid", "snowman", "sled", "dog", "lamp", "duck"]) assert.ok(SPRITES[k], "sprite " + k + " exists")
const a = mulberry32(5)
const b = mulberry32(5)
assert.equal(a(), b(), "the generator is seeded")
assert.equal(rgbToHex(mixRgb(hexToRgb("#000000"), hexToRgb("#ffffff"), 0.5)).length, 7, "colours mix to a hex string")
assert.ok(hash2(1, 2, 3) >= 0 && hash2(1, 2, 3) < 1, "hash2 stays in [0, 1)")
assert.ok(isEmail("a@b.co") && !isEmail("a@b") && !isEmail(""), "email check")

const still = paintWinter(200, 70, 10, true)
const moving = paintWinter(200, 70, 10, false)
assert.equal(still.lamps.length, 4, "four lamps")
assert.equal(still.feet.length, 4, "each lamp has a foot for the lamplighter")
assert.ok(still.ground > 0 && still.ground < 70, "the ground sits inside the scene")
let diff = 0
for (let i = 0; i < still.bg.d.length; i++) if (still.bg.d[i] !== moving.bg.d[i]) diff++
assert.ok(diff > 0, "the still frame has the crowd painted in; the animated one leaves it to the overlay")
assert.equal(still.bg.d.length, 200 * 70 * 4, "raster is W x H x 4")

/* ---------- the folder ---------- */

const files = readdirSync(dir).sort()
assert.deepEqual(files, ["README.md", "demo-compact.tsx", "demo.tsx", `${SLUG}.tsx`], "folder holds only the component, demos and README")
for (const f of files.filter((f) => f.startsWith("demo"))) {
  const d = read(f)
  const di = [...d.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
  assert.deepEqual(di, [`@/components/ui/${SLUG}`], f + ": imports only the component")
  assert.match(d, /className="w-full/, f + ": full width inside 21st's flex wrapper")
}
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(tsconfig.includes(`"@/components/ui/${SLUG}"`), "tsconfig paths line exists")

console.log(SLUG + ": ok")
