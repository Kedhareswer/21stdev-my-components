// Install-safety and cast-layout check for components/lazy-float-pool.
// Run: node tests/lazy-float-pool.test.mjs
//
// The water lives on the GPU and can't be asserted here. What can fail
// silently is everything around it: a root that collapses once installed, art
// that only loads in this repo, and a cast that swims into the wall or into
// each other at an aspect ratio nobody looked at. The second half lifts the
// `// #region cast` block out of the component and runs it.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const dir = new URL("../components/lazy-float-pool/", import.meta.url)
const src = readFileSync(new URL("lazy-float-pool.tsx", dir), "utf8")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const tsconfig = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))

// --- install safety -------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", "lazy-float-pool.tsx"], "folder holds only the publishable files")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.ok(src.includes('style={{ height, width: "100%", background: "#0d5a66" }}'), "the root states its own height, width and colour")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full anywhere — it collapses on an installed page")
assert.doesNotMatch(src, /@import/, "no @import")
assert.doesNotMatch(src, /^\s*(\*|body|html|:root)\s*\{/m, "no bare global resets")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects files over 200 kB")
const imports = [...src.matchAll(/^import .*? from "([^"]+)"/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "React is the only import")
for (const i of imports) assert.ok(pkg.dependencies[i], i + " is declared in the root package.json")
assert.ok(tsconfig.includes('"@/components/ui/lazy-float-pool": ["./components/lazy-float-pool/lazy-float-pool.tsx"]'), "tsconfig paths line")

// The canvas is media: Preflight's max-width must not reach it, and it fills its box by style.
assert.match(src, /style=\{\{ width: "100%", height: "100%", maxWidth: "none" \}\}/, "canvas escapes Preflight and fills the root")

// The art is served from the deployed site with CORS, not from this repo.
const urls = [...src.matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0])
assert.deepEqual(urls, ["https://kedhar-components.pages.dev/lazy-float-pool/cast.webp"], "one absolute art URL")
assert.match(src, /crossOrigin = "anonymous"/, "the atlas is a WebGL texture, so it must load with CORS")
assert.match(src, /img\.onerror = \(\) => \{\}/, "missing art leaves the water running")
assert.match(src, /withCast && atlasReady\) stirCast/, "without art, no invisible cast churns the water")
assert.match(src, /UNPACK_PREMULTIPLY_ALPHA_WEBGL, true/, "premultiplied upload, or the cut-outs get dark halos")

// Motion: reduced motion is one still frame, and the art repaints it when it lands.
assert.match(src, /prefers-reduced-motion: reduce/, "reads reduced motion")
assert.match(src, /!reduced && onScreen && !document\.hidden/, "the loop only runs when motion is allowed and the pool is visible")
assert.match(src, /if \(!raf\) paint\(\)/, "a still frame is repainted once the art arrives")
assert.match(src, /new IntersectionObserver/, "pauses off-screen")
assert.match(src, /visibilitychange/, "pauses in a hidden tab")

// The demo, as 21st shows it: an explicit pixel height inside a full-width wrapper.
assert.match(demo, /from "@\/components\/ui\/lazy-float-pool"/, "demo imports the installed path")
assert.match(demo, /className="relative w-full"/, "the demo root fills 21st's flex shell")
assert.match(demo, /height="\d+px"/, "the demo has an explicit pixel height (100svh renders far too tall in the preview)")
assert.doesNotMatch(demo, /https?:\/\//, "the demo links nowhere")

// --- the cast -------------------------------------------------------------
const start = src.indexOf("// #region cast")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "cast region markers")
const { poolLayout, castPoses, lapPoint, stroke, CAST } = await import(
  "data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end)))
)

const SIZES = [[1440, 720], [1440, 900], [1280, 720], [1920, 1080], [1024, 768], [390, 844], [390, 720], [760, 720], [1342, 663], [720, 720], [600, 900]]

for (const [W, H] of SIZES) {
  const L = poolLayout(W, H)
  // Walls: one width on every side.
  assert.equal(L.fx, L.fy, `${W}x${H}: equal walls`)
  assert.ok(Math.abs(W - L.fw - 2 * L.fx) < 1e-9 && Math.abs(H - L.fh - 2 * L.fy) < 1e-9, `${W}x${H}: floor centred`)

  let prevHead = null
  let minGap = Infinity, worst = ""
  for (let t = 0; t < 120; t += 1 / 30) {
    const poses = castPoses(t, L)
    for (const p of poses) {
      assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.rot), `${W}x${H} t=${t}: ${p.id} finite`)
      // Every body keeps inside the water: its whole footprint within the frame,
      // its centre over the floor.
      assert.ok(p.x - p.r >= 0 && p.x + p.r <= W && p.y - p.r >= 0 && p.y + p.r <= H, `${W}x${H} t=${t.toFixed(2)}: ${p.id} leaves the pool`)
      assert.ok(p.x >= L.fx && p.x <= L.fx + L.fw && p.y >= L.fy && p.y <= L.fy + L.fh, `${W}x${H}: ${p.id} centre over the floor`)
    }
    // Nobody collides — the frog only counts while it is at the surface.
    const up = poses.filter((p) => p.sub < 0.5)
    for (let i = 0; i < up.length; i++)
      for (let j = i + 1; j < up.length; j++) {
        const a = up[i], b = up[j]
        const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r
        if (gap < minGap) { minGap = gap; worst = `${a.id}/${b.id} t=${t.toFixed(2)}` }
      }
    // The swimmer turns smoothly: no heading snaps at the walls.
    const pg = poses.find((p) => p.id === "penguin")
    const head = Math.atan2(pg.hy, pg.hx)
    if (prevHead !== null) {
      let dh = Math.abs(head - prevHead)
      dh = Math.min(dh, 2 * Math.PI - dh)
      assert.ok(dh < 0.25, `${W}x${H} t=${t.toFixed(2)}: heading snapped by ${dh.toFixed(3)} rad`)
    }
    prevHead = head
  }
  assert.ok(minGap >= 0, `${W}x${H}: bodies collide (${worst}, gap ${minGap.toFixed(1)}px)`)
}

// The lap is continuous everywhere, including across its own seam.
{
  const L = poolLayout(1440, 720)
  const { per } = lapPoint(L, 0)
  let prev = lapPoint(L, -0.5).p
  for (let d = 0; d <= per + 1; d += 0.5) {
    const p = lapPoint(L, d).p
    assert.ok(Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 0.51, `lap jumps at ${d}`)
    prev = p
  }
}

// The stroke: a pull that reaches back, a recovery that returns, no jump at the wrap.
{
  let prev = stroke(0).a
  let max = 0
  for (let p = 0.002; p <= 2; p += 0.002) {
    const s = stroke(p)
    assert.ok(Math.abs(s.a - prev) < 0.06, `stroke jumps at ${p.toFixed(3)}`)
    max = Math.max(max, s.a)
    prev = s.a
  }
  assert.ok(max > 2.5, "the pull reaches well behind the shoulder")
  assert.equal(stroke(0.3).under, true, "pulling happens under water")
  assert.equal(stroke(0.8).under, false, "recovery happens over it")
}

// Moods are distinct: the swimmer covers ground, the otter barely does.
{
  const L = poolLayout(1440, 900)
  const path = (id) => {
    let len = 0, prev = null
    for (let t = 0; t < 20; t += 0.05) {
      const p = castPoses(t, L).find((q) => q.id === id)
      if (prev) len += Math.hypot(p.x - prev.x, p.y - prev.y)
      prev = p
    }
    return len / 20
  }
  const swim = path("penguin"), otter = path("otter"), bear = path("bear")
  assert.ok(swim > 200, `the swimmer swims hard (${swim.toFixed(0)} px/s)`)
  assert.ok(otter < 15 && bear < 10, `the floaters drift slowly (${otter.toFixed(1)}, ${bear.toFixed(1)} px/s)`)
  const spins = castPoses(10, L).find((q) => q.id === "bear").rot - castPoses(0, L).find((q) => q.id === "bear").rot
  assert.ok(spins > 1, "the sleepy bear slowly spins")
  const subs = []
  for (let t = 0; t < 8; t += 0.1) subs.push(castPoses(t, L).find((q) => q.id === "frog").sub)
  assert.ok(Math.min(...subs) === 0 && Math.max(...subs) === 1, "the frog goes under and comes back up")
}

console.log("lazy-float-pool: ok")
