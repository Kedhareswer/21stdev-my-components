// Install-safety, timeline and geometry checks for splash-stencil-hero.
// Run: node tests/splash-stencil-hero.test.mjs

import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/splash-stencil-hero/", import.meta.url)
const src = readFileSync(new URL("splash-stencil-hero.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// ---- 1. Install safety -----------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "no dependencies beyond react")
assert.doesNotMatch(src, /@import/, "no @import")
assert.deepEqual([...src.matchAll(/https?:\/\/[^\s"']+/g)].map((m) => m[0]), ["https://fonts.googleapis.com/css2?family=Anton&display=swap"], "the only remote URL is the display face")
assert.doesNotMatch(src + demo, /codepen|loficodes|davidfitz|splatter/i, "no reference identifiers or its title")
assert.ok(src.includes('height = "100svh"'), "height defaults to a definite length")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.match(src, /\.ssh-root \{[^}]*width: 100%/, "the root fills a centring host instead of shrinking to 0px")
assert.match(src, /\.ssh-canvas \{[^}]*max-width: none/, "the canvas overrides Preflight's max-width")
assert.ok(src.includes("style={{ height, background: PAPER, color: INK"), "fixed palette on the root, never inherited")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "no host colours")
assert.ok(src.includes("prefers-reduced-motion"), "honours reduced motion")
assert.ok(src.includes("if (still) { finishInstantly()"), "reduced motion paints the complete hero at once")
assert.ok(src.includes('role="progressbar"') && src.includes('setAttribute("aria-valuenow"'), "progress is reported to assistive tech")
assert.ok(src.includes('<h1 ref={wordRef} className="ssh-word">{word}</h1>'), "the canvas wordmark is a real heading")
assert.ok(src.includes('nav.setAttribute("inert", "")') && src.includes('nav.removeAttribute("inert")'), "nav is inert until the hero is in")
assert.ok(src.includes("onLoadedRef.current?.()"), "onLoaded through a ref")
assert.doesNotMatch(src, /\}, \[[^\]]*\bonLoaded\b[^\]]*\]\)/, "effects must not depend on onLoaded identity")
assert.ok(src.includes("cancelAnimationFrame(raf)") && src.includes("ro.disconnect()"), "loop and observer torn down")
assert.ok(src.includes('removeEventListener("pointerdown"') && src.includes('removeEventListener("pointermove"'), "pointer listeners torn down")
assert.ok(src.includes("Math.min(2, window.devicePixelRatio"), "backing store at device pixels (no pixelated paint)")
assert.ok(src.includes("palKey"), "palette arrays don't restart the effect on every render")

// The 21st CLI hangs on generics ahead of the first JSX close tag.
const head = src.slice(0, src.indexOf("</"))
assert.equal(head.match(/use(State|Ref|Memo|Callback)<|Partial<|Record<|Array<|Map<|ReturnType<typeof use|React\.[A-Za-z]+<|\[K in /g), null, "no generics before the JSX")

// Scoped CSS
const css = src.match(/const SS_CSS = `([\s\S]*?)`/)[1]
assert.doesNotMatch(css, /\$\{|`/, "no interpolation or backticks in the CSS string")
for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(?<=^|[{}])\s*([^{}@]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (/^(from|to|[\d.]+%)/.test(sel)) continue
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".ssh-")), `unscoped selector: ${sel}`)
}
assert.match(css, /prefers-reduced-motion: reduce\) \{ \.ssh-in \{ transition: none/, "build-in is still under reduced motion")

// One CTA, one line, a thin nav; copy is about Kedhareswer with placeholders
assert.equal((src.match(/className="ssh-cta/g) || []).length, 1, "exactly one CTA")
assert.ok(src.includes('word = "KEDHAR"') && /Client\\u00a01, Client\\u00a02 and Client\\u00a03/.test(src), "copy is about Kedhareswer with Client placeholders")

// Demo: the component alone, bounded so the hero never scrolls
assert.match(demo, /<SplashStencilHero height="min\(100svh, 720px\)" \/>/, "demo is the component alone at ~720px, never taller than the viewport")
assert.match(demo, /from "@\/components\/ui\/splash-stencil-hero"/)
assert.ok(tsconfig.includes('"@/components/ui/splash-stencil-hero": ["./components/splash-stencil-hero/splash-stencil-hero.tsx"]'), "tsconfig path line")

// ---- 2. Timeline -----------------------------------------------------------
for (const p of ['"wait"', '"load"', '"seal"', '"cover"', '"hero"']) assert.ok(src.includes("phase = " + p) || src.includes("let phase = " + p), `phase ${p}`)
// the count is a paper knockout, baked into the paint at 100 and then painted out
assert.ok(src.includes("c.fillStyle = PAPER") && src.includes("drawCount(pg, 100)"), "count knocked out, then baked at 100")
assert.ok(src.includes("sealSplats().forEach") && src.includes("flurry().forEach"), "the seal and its flurry paint the count out")
// the hand-off is paint, not a crossfade: paper splats cut to outside the letters
assert.ok(src.includes('tg.globalCompositeOperation = "destination-out"') && src.includes("tg.drawImage(mask, 0, 0)"), "paper is cut to outside the letters")
assert.doesNotMatch(src, /globalAlpha/, "no opacity fades anywhere in the canvas: every change is paint landing")
// future-dated splats (the seal stagger) draw nothing before their impact
assert.ok(src.includes("if (k < 0) return"), "a scheduled splat is invisible until it lands")
// build-in beats ~0.35 s apart
const delays = [...src.matchAll(/"--ssh-d" as string\]: "([\d.]+)s"/g)].map((m) => +m[1])
assert.deepEqual(delays, [0.35, 0.7, 1.05], "nav, line, CTA at 0.35 s beats")

// ---- 3. Helpers, executed --------------------------------------------------
const start = src.indexOf("// #region helpers")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "helpers region markers missing")
const js = stripTypeScriptTypes(src.slice(start, end).replace(/WEIGHTS\[i\]/g, "[0.3, 0.3, 0.27, 0.13][i]"))
const h = await import("data:text/javascript," + encodeURIComponent(js))

// progress: 0 → exactly 1, monotonic
assert.equal(h.sshProgress(0), 0)
assert.equal(h.sshProgress(1), 1)
let prev = -1
for (let i = 0; i <= 200; i++) { const p = h.sshProgress(i / 200); assert.ok(p >= prev); prev = p }

// seeded shapes are repeatable and follow the reference's anatomy
const a = h.sshShape(100, h.sshRng(5)), b = h.sshShape(100, h.sshRng(5))
assert.deepEqual(a, b, "same seed, same splat")
assert.equal(a.blob.length, 28)
assert.ok(a.streaks.length >= 4 && a.streaks.length <= 11)
assert.ok(a.drops.length >= 6 && a.drops.length <= 19)
for (const [x, y] of a.blob) assert.ok(Math.hypot(x, y) >= 60 - 1e-9 && Math.hypot(x, y) <= 105 + 1e-9)
// a flick aims its streaks along the drag
const f = h.sshShape(40, h.sshRng(9), { dir: 0, spread: 0.35 })
for (const s of f.streaks) assert.ok(Math.abs(Math.atan2(s.ey, s.ex)) <= 0.35 + 1e-9)

// schedule: three beats in order, inside the load
const sched = h.sshSchedule(h.sshRng(7))
assert.equal(sched.length, 14 + 70 + 320)
for (let i = 1; i < sched.length; i++) assert.ok(sched[i].p >= sched[i - 1].p)
const band = (l) => sched.filter((s) => s.layer === l).map((s) => s.p)
assert.ok(Math.max(...band("big")) <= 0.42 && Math.min(...band("mid")) >= 0.42 && Math.max(...band("mid")) <= 0.75 && Math.min(...band("speck")) >= 0.75)
assert.ok(Math.max(...sched.map((s) => s.p)) < 1, "everything lands before 100")

// polygon blob: its inner radius is never below SSH_BLOB_MIN * s
const inside = (pts, x, y) => pts.some((p) => Math.hypot(x - p.x, y - p.y) <= h.SSH_BLOB_MIN * p.s)
// the first throws cover the whole letter band; the seal covers the whole count
for (const [x0, x1, y0, y1] of [[36, 1404, 128, 540], [16, 374, 80, 300], [600, 840, 300, 420]]) {
  const row = h.sshCoverRow(x0, x1, y0, y1, h.sshRng(3))
  for (let x = x0; x <= x1; x += 4) for (let y = y0; y <= y1; y += 4) assert.ok(inside(row, x, y), `band gap at ${x},${y}`)
}
// the paper cover leaves no paint outside the letters
for (const [w, hh] of [[1440, 900], [390, 844], [674, 420], [1920, 720]]) {
  const grid = h.sshCoverGrid(w, hh, h.sshRng(71))
  for (let x = 0; x <= w; x += 6) for (let y = 0; y <= hh; y += 6) assert.ok(inside(grid, x, y), `cover gap at ${x},${y} (${w}x${hh})`)
}

// colour picks follow the weights and never leave the palette
const pal = ["#a", "#b", "#c", "#d"]
const rng = h.sshRng(1)
const tally = { "#a": 0, "#b": 0, "#c": 0, "#d": 0 }
for (let i = 0; i < 20000; i++) tally[h.sshPick(rng(), pal)]++
assert.ok(tally["#d"] / 20000 > 0.1 && tally["#d"] / 20000 < 0.16, "ink is the rare colour")

console.log("splash-stencil-hero: all checks passed")
