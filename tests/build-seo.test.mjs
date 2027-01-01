// The search pages are built from the README catalog: every section has a page,
// and README text survives the trip to plain text.
// Run: node tests/build-seo.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"

const read = (f) => readFileSync(new URL("../" + f, import.meta.url), "utf8").replace(/\r\n/g, "\n")
const script = read("scripts/build-seo.mjs")
const { plain, cut, opening } = new Function(script.match(/\/\/ #region text\n([\s\S]*?)\/\/ #endregion/)[1] + "; return { plain, cut, opening }")()

assert.equal(plain("A **bold** [link](https://x.y) and `code`, *soft*."), "A bold link and code, soft.")
assert.ok(cut("one two three four", 12).length <= 12)
assert.deepEqual(opening("# Name\n\nFirst line\ncontinues.\n\n- **Item:** one\n  more\n\n## Props\n\nno"), [
  { text: "First line continues." },
  { li: true, text: "Item: one more" },
])

for (const [, name] of read("README.md").matchAll(/<summary><b>([^<]+)<\/b>/g))
  assert.ok(script.includes(`"${name.trim()}":`) || script.includes(`  ${name.trim()}:`), "no search page for README section " + name)

// what the script replaces in the built index
assert.match(read("dev/index.html"), /<div id="root"><\/div>/)
assert.match(read("dev/index.html"), /<title>.+<\/title>/)
console.log("build-seo: ok")
