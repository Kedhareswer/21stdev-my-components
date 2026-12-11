// Install-safety and spin-physics checks for components/gust-signpost-hero.
// Run: node tests/gust-signpost-hero.test.mjs
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "gust-signpost-hero"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const demoFull = readFileSync(new URL("demo-full.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---------- install safety ----------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo-full.tsx", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React only")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
for (const d of [demo, demoFull]) assert.match(d, /from "@\/components\/ui\/gust-signpost-hero"/, "demo imports the installed path")
assert.match(demo, /height="\d+px"/, "demo uses a px height")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /export default function GustSignpostHero\(/, "default export")
assert.doesNotMatch(src + demo + demoFull, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (21st tokenizer)")
assert.doesNotMatch(src, /text-foreground|bg-foreground|getComputedStyle/, "palette is fixed on the root, not read from the host")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /style=\{\{ height, background: "#fbfbf8", color: "#1d3bd8", \.\.\.style \}\}/, "root gets its height and palette inline")
assert.ok(Buffer.byteLength(src) < 200_000, "under 21st's 200 kB limit")
assert.doesNotMatch(src, /<img /, "no raster images to load")
assert.doesNotMatch(src, /\bfilter:|backdrop-filter/, "no CSS filters on the spinning layers")

// no reference identifiers or lifted copy
const REFERENCE = [/portfolio/i, /graphic design/i, /multimedia/i, /hanoi/i, /\bhnc\b/i, /d[oỗ] vi[eệ]t d[uũ]ng/i, /dng79/i, /behance/i, /dungdoviet/i, /zudo/i, /dezign/i, /salt/i, /lemon/i, /suku/i, /project 01/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + demoFull + readme, re, "reference copy or identifier: " + re)
assert.match(src, /kedhareswer\.12110626@gmail\.com/, "his own email")
assert.match(src, /href=\{"mailto:" \+ email\}/, "the one CTA mails him")
assert.equal((src.match(/<a /g) || []).length, 1, "one link: the CTA")
assert.equal((src.match(/<h1 /g) || []).length, 1, "one headline")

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
  assert.ok(sel.split(",").every((s) => s.trim().startsWith(".gs-")), "unscoped selector: " + sel)
}
assert.ok(rules >= 40, "the scope check saw real rules, saw " + rules)
assert.match(flat, /\.gs-root\{position:relative;box-sizing:border-box;width:100%;[^}]*container-type:size/, "root is border-box, states its width, and is the size container")
assert.match(flat, /\.gs-tex\{[^}]*max-width:none/, "Preflight cannot shrink the textures")
assert.match(flat, /\.gs-arrow\{[^}]*max-width:none/, "or the arrow")
assert.match(flat, /\.gs-stk\{[^}]*max-width:none/, "or the stickers")
assert.match(flat, /\.gs-scene\{[^}]*transform-style:preserve-3d/, "pole and signs share one 3D context")
assert.match(flat, /\.gs-face\{[^}]*backface-visibility:hidden/, "two-sided plates")
assert.match(flat, /\.gs-back\{transform:rotateY\(180deg\)/, "the back face is turned to read the right way round")
assert.match(flat, /\.gs-back \.gs-arrow\{[^}]*scaleX\(-1\)/, "the back's arrow points the same way in the world")
assert.match(flat, /prefers-reduced-motion: reduce\)\{\.gs-sign,\.gs-lab\{transition:none!important\}/, "reduced motion stops the fades")
assert.match(src, /reduced\.current = matchMedia\("\(prefers-reduced-motion: reduce\)"\)\.matches/, "reduced motion is read")
assert.match(src, /if \(reduced\.current\) return/, "reduced motion: no spin on click")
assert.match(flat, /\.gs-gust:focus-visible\{opacity:1;clip-path:none\}/, "keyboard gust button shows on focus")
assert.match(src, /closest\("a,button"\)\) return/, "clicks on the CTA or button do not also gust")
assert.match(flat, /@container \(max-height: 520px\) and \(min-width: 560px\)\{[^}]*\}[^@]*grid-template-areas:'\. gust topic' '\. \. \.' 'cta handle \.'/, "21st's corners (top-left, bottom-right) stay empty in its preview frame")
assert.ok(existsSync(new URL("../media/" + slug + "/cover.png", import.meta.url)), "cover exists")
assert.ok(existsSync(new URL("../media/" + slug + "/thumb.webp", import.meta.url)), "thumb exists")

// ---------- the spin, as shipped ----------
const start = src.indexOf("// #region spin")
const end = src.indexOf("// #endregion")
assert.ok(start > -1 && end > start, "region markers")
const S = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end))))
const { SPIN, makeSpinner, gust, stepSpinner, coastTarget, coastRate, strengthFor } = S

// simulate: gusts at given times; returns per-step [t, a, w]
function sim(i, gusts, { fps = 60, until = 12 } = {}) {
  const s = makeSpinner()
  const out = []
  let t = 0
  const dt = 1 / fps
  const q = [...gusts]
  const steps = Math.round(until * fps)
  for (let k = 1; k <= steps; k++) {
    while (q.length && q[0].at <= t + 1e-9) { const g = q.shift(); gust(s, i, t, g.str, g.dir, 0) }
    t = k / fps
    stepSpinner(s, i, t, dt)
    out.push([t, s.a, s.w, s.mode])
    if (s.mode === "rest" && !q.length && t > 0.5) break
  }
  return { s, out }
}

for (const i of [0, 1]) {
  // one gust: spikes, then only slows; never reverses; ends exactly at rest on a whole turn
  const { s, out } = sim(i, [{ at: 0, str: 1, dir: 1 }])
  assert.equal(s.mode, "rest", "sign " + i + " comes to rest")
  assert.equal(s.a, 0, "and faces the front (angle reset to 0 = a whole number of turns)")
  const w = out.map((r) => r[2])
  const pk = w.indexOf(Math.max(...w))
  assert.ok(out[pk][0] > 0.15 && out[pk][0] < 0.3, "sign " + i + " peaks while the gust pushes (" + out[pk][0].toFixed(2) + " s)")
  for (let k = pk + 1; k < w.length; k++) assert.ok(w[k] <= w[k - 1] + 1e-6, "sign " + i + " only slows after the peak (step " + k + ": " + w[k - 1] + " -> " + w[k] + ")")
  assert.ok(Math.min(...w) >= -1e-6, "sign " + i + " never spins backwards")
  const last = out[out.length - 1][0]
  assert.ok(last > 1.5 && last < 5.5, "sign " + i + " settles in a heavy but bounded time: " + last.toFixed(2) + " s")
  const turns = Math.max(...out.map((r) => r[1])) / 360
  assert.ok(turns >= 0.99 && turns <= 3.2, "sign " + i + " turns " + turns.toFixed(2))
  // left-hand gust spins the other way
  const L = sim(i, [{ at: 0, str: 1, dir: -1 }])
  assert.ok(Math.max(...L.out.map((r) => r[2])) <= 1e-6, "a gust from the left only spins it the other way")
  // frame-rate independence: 30 vs 144 fps land on the same angle at 1 s
  const A = sim(i, [{ at: 0, str: 1, dir: 1 }], { fps: 30, until: 1 }).s.a
  const B = sim(i, [{ at: 0, str: 1, dir: 1 }], { fps: 144, until: 1 }).s.a
  assert.ok(Math.abs(A - B) < 1.5, "sign " + i + " angle at 1 s is frame-rate independent (" + A.toFixed(2) + " vs " + B.toFixed(2) + ")")
  // repeated gusts add up but are capped, and still settle
  const M = sim(i, [{ at: 0, str: 1.4, dir: 1 }, { at: 0.28, str: 1.4, dir: 1 }, { at: 0.56, str: 1.4, dir: 1 }, { at: 0.84, str: 1.4, dir: 1 }], { until: 20 })
  assert.ok(Math.max(...M.out.map((r) => r[2])) <= SPIN.cap + 1e-6, "angular velocity is capped")
  assert.ok(Math.max(...M.out.map((r) => r[2])) > Math.max(...w) + 200, "a second gust adds to the spin")
  assert.equal(M.s.mode, "rest", "a storm of clicks still settles")
  assert.ok(M.out[M.out.length - 1][0] < 8, "even four stacked gusts settle within 8 s (" + M.out[M.out.length - 1][0].toFixed(2) + " s)")
  // a gust against the spin brakes it, never snaps
  const O = sim(i, [{ at: 0, str: 1, dir: 1 }, { at: 0.6, str: 1, dir: -1 }])
  const ow = O.out.map((r) => r[2])
  // the most one frame can change: the push torque's peak, or the drag; anything more is a snap
  const lim = Math.max((SPIN.kick / SPIN.inertia[i]) * Math.PI / (2 * SPIN.push), SPIN.cap / SPIN.tau[i]) / 60 * 1.05
  for (let k = 1; k < ow.length; k++) assert.ok(Math.abs(ow[k] - ow[k - 1]) <= lim, "no snap: velocity step " + (ow[k] - ow[k - 1]).toFixed(1) + " deg/s at step " + k + " (limit " + lim.toFixed(1) + ")")
  assert.equal(O.s.mode, "rest", "an opposing gust still settles")
}
// the heavier lower sign lags and runs longer
assert.ok(SPIN.inertia[1] > SPIN.inertia[0] && SPIN.tau[1] > SPIN.tau[0], "the lower sign is heavier")
assert.ok(SPIN.stagger >= 0.08 && SPIN.stagger <= 0.2, "staggered start")
// the coast stops on a whole turn ahead, and brakes from the hand-off without overshoot
for (const [a, w] of [[37, 300], [200, 290], [-50, -280], [700, 120], [10, 900], [340, 60]]) {
  const tau = 0.9
  const { target: t, plan } = coastTarget(a, w, tau)
  assert.equal(Math.abs(t % 360), 0, "coast stops on a whole turn")
  assert.ok((t - a) * Math.sign(w) > 0, "ahead of the sign")
  const E = a + w * tau
  if (plan === 1) assert.ok((t - a) * Math.sign(w) >= SPIN.minShare * Math.abs(w) * tau - 1e-9 && (E - t) * Math.sign(w) >= -1e-9, "plan 1 stops before the drift end, not too close")
  else assert.ok((t - E) * Math.sign(w) > 0, "plan 2 goes round past the drift end")
  const d = Math.abs(t - a)
  const L = coastRate(d, w, tau)
  assert.ok(L * d >= Math.abs(w) - 1e-9, "no overshoot (L d >= v0)")
  assert.ok(L * d <= 2 * Math.abs(w) + 1e-9, "brakes from the start (L d <= 2 v0)")
  // braking at the hand-off equals the drag's when the stop is within reach
  const r = d / (Math.abs(w) * tau)
  if (r <= 1) assert.ok(Math.abs(L * (2 * Math.abs(w) - L * d) - Math.abs(w) / tau) < 1e-6, "seamless hand-off")
}
// a longer lever pushes harder
assert.ok(strengthFor(10, 400) < strengthFor(390, 400), "clicks far from the pole push harder")
assert.ok(strengthFor(-390, 400) === strengthFor(390, 400), "symmetric")
console.log("gust-signpost-hero: all checks passed")
