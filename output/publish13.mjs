import { execFileSync } from "node:child_process"
import { writeFileSync, readFileSync, existsSync } from "node:fs"
const L = {
  "wander-object-canvas": ["Wander Object Canvas", "A browsing section with two ways of looking at the same still-life objects. Drag the table and it carries on with inertia, nearer objects sliding further than far ones, the one under the pointer lifting to show its name. One toggle ripples every object into an aligned, numbered grid to compare, and back again mid-way without losing place. Keyboard and reduced-motion friendly.", "animation,interactive,image", null],
  "lamplit-scroll-story": ["Lamplit Scroll Story", "A product story told sideways. The stage pins and scrolling carries three chapters right to left: a lamp alone in the dark, a close look at linen and brass, then the lamp in a lived-in corner. Pull the cord and warm light grows out of the shade across the photograph and spills onto the wall, shifting the whole page from night to lamplight. One CTA, honours reduced motion.", "hero,landing-page,animation,interactive,image", "hero-landing-pages"],
  "glimmer-pool-preloader": ["Glimmer Pool Preloader", "A loading gate made of light, filmed through a lens. A glint opens along the horizon of a black lacquer floor, a fountain of coloured sparks rains onto it as the count climbs, and at 100 every spark is drawn into your wordmark as focus pulls onto the word. Loops by default; honours reduced motion.", "preloader,animation,interactive,image", null],
  "splash-stencil-hero": ["Splash Stencil Hero", "A preloader that hands off into a full-screen wordmark hero with no fade, only more paint. Splats land on warm paper as the count climbs, then paper is splashed back everywhere except inside the letters, wet drips run off the type, and the nav, line and one CTA rise in. Honours reduced motion.", "hero,preloader,animation,interactive,image", "hero-landing-pages"],
}
const ids = existsSync("publish13-ids.json") ? JSON.parse(readFileSync("publish13-ids.json", "utf8")) : {}
const run = (args, cwd) => { try { return execFileSync("21st", args, { cwd, encoding: "utf8", shell: true, stdio: ["ignore", "pipe", "pipe"], timeout: 240000 }) } catch (e) { return "ERR " + (e.stdout || "") + (e.stderr || "") } }
const q = (s) => '"' + s.replace(/"/g, '\\"') + '"'
for (const [slug, [name, desc, tags, lib]] of Object.entries(L)) {
  if (process.env.ONLY && !process.env.ONLY.split(",").includes(slug)) continue
  const cwd = "publish-src/" + slug
  if (!ids[slug]) {
    const out = run(["publish", slug + ".tsx", "--demo", "./demo.tsx", "--name", q(name), "--slug", slug, "--registry", "blocks", ...(lib ? ["--to", lib] : []), "--preview", "../../../media/" + slug + "/cover.png", "--description", q(desc), "--tags", tags, "--auto", "--no-open", "--json"], cwd)
    const m = out.match(/"component_id"\s*:\s*(\d+)/) || out.match(/component:(\d+)/)
    console.log(slug, "publish:", m ? m[1] : out.slice(-700))
    if (!m) continue
    ids[slug] = Number(m[1]); writeFileSync("publish13-ids.json", JSON.stringify(ids, null, 2))
  }
  console.log(slug, "edit:", run(["edit", "component:" + ids[slug], "--type", "component", "--description", q(desc), "--tags", tags], cwd).trim().split("\n").pop())
  console.log(slug, "submit:", run(["submit", slug], cwd).trim().split("\n").pop())
}
