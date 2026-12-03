// Install-safety and form-logic check for components/vale-waitlist-footer.
// Run: node tests/vale-waitlist-footer.test.mjs
//
// First half: source assertions for the rules that only fail once the file is
// installed elsewhere. Second half: lifts the "// #region form" block out of
// the component and runs it, so the waitlist's phases and validation hold.
import assert from "node:assert/strict"
import { readFileSync, readdirSync, existsSync } from "node:fs"
import { liftRegion } from "./_component-safety.mjs"

const slug = "vale-waitlist-footer"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "root height defaults to a definite length")
assert.ok(src.includes("height,\n          width: \"100%\""), "root gets the height prop and width:100%")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full")
assert.match(demo, /height=\{4[23]\d\}/, "demo fits 21st's ~420 px preview")
assert.match(demo, /from "@\/components\/ui\/vale-waitlist-footer"/, "demo imports the installed path")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.ok(Buffer.byteLength(src) < 60 * 1024, "stays lean")
const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "needs nothing but react")

// Own palette on the root; never the host's colours.
assert.ok(src.includes('"--vwf-ink": INK,') && src.includes('"--vwf-text": CARD_TEXT,'), "root sets its own palette")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle/, "never inherits host colours")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.doesNotMatch(css, /"\s*(\*|body|html|:root)\s*\{/, "no bare global resets")
const flat = css.replace(/"\s*\+\s*\n\s*(\/\/[^\n]*\n\s*)*"/g, "")
let rules = 0
for (const m of flat.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || sel.startsWith("const CSS") || /^(from|to|\d)/.test(sel)) continue
  rules++
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".vwf-"), "unscoped selector " + part)
}
assert.ok(rules > 40, "the scope check saw real rules: " + rules)
assert.match(flat, /\.vwf-root img\{[^}]*max-width:none/, "images override Preflight's max-width")
assert.match(flat, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "pointer parallax checks reduced motion")
assert.match(flat, /@container \(max-width:640px\)\{\.vwf-c2\{flex-direction:column/, "contact strip stacks below 640 px")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--vwf-") || v === "--vx" || v === "--vy", "only its own variables: " + v)

// The edge is a mask, so it fades to the page; no white wash over the scene.
assert.match(src, /maskImage: mask/, "the scene is masked")
assert.match(src, /feTurbulence/, "the mask edge is noisy, not a plain ellipse")
assert.doesNotMatch(flat, /\.vwf-scene[^{]*\{[^}]*background/, "no painted backdrop behind the scene")

// Art comes from the site, and every file exists in dev/public for the deploy.
assert.match(src, /SITE = "https:\/\/kedhar-components\.pages\.dev\/vale-waitlist-footer\/"/, "art base URL")
const files = [...src.matchAll(/"([a-z0-9-]+\.webp)"/g)].map((m) => m[1])
assert.ok(files.length >= 6, "art files listed: " + files.length)
for (const f of files) assert.ok(existsSync(new URL("../dev/public/" + slug + "/" + f, import.meta.url)), "missing dev/public/" + slug + "/" + f)

// Links are links; the join is a real labelled form.
assert.match(src, /<a key=\{l\.label\} className="vwf-link" href=\{l\.href\}/, "contact buttons are anchors")
assert.match(src, /<label className="vwf-sr" htmlFor=\{id\}>/, "the field has a label")
assert.match(src, /role=\{error \? "alert"/, "errors are announced")
assert.match(src, /e\.key === "Escape"/, "Escape closes the field")

// Copy is original and about Kedhar.
for (const bad of [/AI Art/i, /Discord/, /Take the Leap/i, /coolest and newest/i, /Join Community/i, /Get in touch with us/i]) {
  assert.doesNotMatch(src + demo, bad, "reference copy left in: " + bad)
}
assert.match(src, /brand = "Kedhar"/, "copy is about Kedhar")
assert.match(readme, /## Props/, "README documents props")

// --- form logic -------------------------------------------------------------
const { isEmail, submitStep, maskEmail } = await liftRegion(src, "form")
for (const ok of ["a@b.co", "kedhar@site.dev", " x.y+z@mail.example.org "]) assert.ok(isEmail(ok), "valid: " + ok)
for (const bad of ["", "a@b", "a b@c.de", "@c.de", "a@.de", "a@b.", "plain"]) assert.ok(!isEmail(bad), "invalid: " + bad)

assert.deepEqual(submitStep("idle", ""), { phase: "open", error: "", send: false }, "first press opens the field")
assert.equal(submitStep("open", "  ").phase, "open")
assert.match(submitStep("open", "").error, /email/, "empty submit explains")
assert.match(submitStep("open", "kedhar@").error, /doesn't look like an email/, "bad address explains")
assert.deepEqual(submitStep("open", "kedhar@site.dev"), { phase: "sending", error: "", send: true }, "good address sends")
assert.deepEqual(submitStep("sending", "kedhar@site.dev"), { phase: "sending", error: "", send: false }, "no double send")
assert.deepEqual(submitStep("done", "kedhar@site.dev"), { phase: "done", error: "", send: false }, "done stays done")
assert.equal(maskEmail("kedhar@site.dev"), "k•••r@site.dev")
assert.equal(maskEmail("ab@x.io"), "a•@x.io")

console.log("vale-waitlist-footer: ok (" + rules + " scoped rules)")
