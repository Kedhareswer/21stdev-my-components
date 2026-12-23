// The index must never mix templates and components: the folder name, the README
// catalog and scripts/templates.json have to agree on which one a piece is.
// Run: node tests/catalog-kinds.test.mjs
import assert from "node:assert/strict"
import { execSync } from "node:child_process"
import { existsSync, readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const root = new URL("../", import.meta.url)
const read = (f) => readFileSync(new URL(f, root), "utf8").replace(/\r\n/g, "\n")

const region = read("dev/main.tsx").match(/\/\/ #region kind\n([\s\S]*?)\/\/ #endregion/)[1]
const { TEMPLATES, isTemplate, kindOf } = new Function(
  stripTypeScriptTypes(region) + "; return { TEMPLATES, isTemplate, kindOf }",
)()

// slug -> README section, read the way vite.config.ts reads it
const catalog = {}
let section = ""
for (const line of read("README.md").split("\n")) {
  const head = line.match(/<summary><b>([^<]+)<\/b>/)
  if (head) section = head[1].trim()
  if (line.startsWith("</details>")) section = ""
  const slug = line.match(/\]\(components\/([^)/]+)\)/)?.[1]
  if (section && slug && !(slug in catalog)) catalog[slug] = section
}

// every folder, README row or not, lands on the right tab
for (const slug of readdirSync(new URL("components/", root))) {
  assert.equal(kindOf(slug, {}) === TEMPLATES, isTemplate(slug), slug + ": sorted by name before it has a README row")
  if (/-template$/.test(slug)) assert.equal(kindOf(slug, catalog), TEMPLATES, slug + " is a template")
}
assert.equal(kindOf("brand-new-template", {}), TEMPLATES)
assert.equal(kindOf("brand-new-hero", {}), "Hero sections")
assert.equal(kindOf("brand-new-thing", {}), "Other")

// a template without a template name in the README; it predates the rule and slugs are frozen
const OLD_NAMES = ["exploded-assembly-scroll"]

const wrong = Object.entries(catalog).filter(
  ([slug, kind]) => (kind === TEMPLATES) !== (isTemplate(slug) || OLD_NAMES.includes(slug)),
)
assert.deepEqual(wrong, [], "README section and folder name agree on template or component")

// anything git tracks has its README row (a folder still being built is exempt)
const tracked = new Set(
  execSync("git ls-files components", { cwd: root, encoding: "utf8" }).split("\n").map((p) => p.split("/")[1]).filter(Boolean),
)
const missing = [...tracked].filter((s) => existsSync(new URL("components/" + s, root)) && !catalog[s])
assert.deepEqual(missing, [], "every committed piece has a README catalog row")

for (const { slug } of JSON.parse(read("scripts/templates.json")).templates)
  assert.equal(kindOf(slug, catalog), TEMPLATES, slug + " is listed as a template on 21st")

console.log("catalog-kinds: ok, " + tracked.size + " pieces")
