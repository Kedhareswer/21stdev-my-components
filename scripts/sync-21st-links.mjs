// Refreshes dev/21st-links.json: each piece's public page on 21st.dev, shown as
// a "21st.dev" link on its index card. Components come from the 21st CLI (only
// published + public ones, so a private or unlisted piece never gets a dead
// link). Templates are listed on 21st under their own names, so their map
// (repo slug -> 21st template slug) is kept by hand in the same file; add a
// line there when a template goes live.
//
// Run: node scripts/sync-21st-links.mjs   (needs `21st login`)
import { execSync } from "node:child_process"
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const root = join(import.meta.dirname, "..")
const file = join(root, "dev", "21st-links.json")
const prev = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { templates: {} }

const { components } = JSON.parse(
  execSync("21st components --status all --scope all --json", { encoding: "utf8", maxBuffer: 64 << 20 }),
)
const live = {}
for (const c of components.items) {
  if (c.status === "published" && c.visibility === "public" && existsSync(join(root, "components", c.slug))) {
    live[c.slug] = c.slug
  }
}
const sorted = (o) => Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)))
const templates = Object.fromEntries(
  Object.entries(prev.templates).filter(([slug]) => existsSync(join(root, "components", slug))),
)
writeFileSync(file, JSON.stringify({ components: sorted(live), templates: sorted(templates) }, null, 2) + "\n")
console.log(`21st links: ${Object.keys(live).length} components, ${Object.keys(templates).length} templates`)
