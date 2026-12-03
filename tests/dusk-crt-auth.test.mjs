// Install-safety, accessibility and motion checks for components/dusk-crt-auth.
// Run: node tests/dusk-crt-auth.test.mjs
//
// First half: source assertions for the rules that only fail once the file is
// installed somewhere else. Second half: lifts the "validate" and "timeline"
// regions out of the component and runs them.
import assert from "node:assert/strict"
import { readFileSync, readdirSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "dusk-crt-auth"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const src = readFileSync(new URL(slug + ".tsx", dir), "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"))
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")

// --- install safety -------------------------------------------------------
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.match(src, /^"use client"/, "client component")
assert.match(src, /height = "100svh"/, "root height defaults to a definite length")
assert.match(src, /style=\{\{ height, width: "100%"/, "root gets the height prop and width:100%")
assert.doesNotMatch(src + demo, /\bh-full\b/, "no h-full: percentage heights collapse once installed")
// 21st's preview frame is about 674 x 420: a taller demo scrolls inside it.
// Wide frames get at most 440 px; phones (under ~600 px wide) get the whole screen.
const dh = (demo.match(/height="([^"]+)"/) || [])[1]
assert.equal(dh, "min(100svh, max(440px, (720px - 100vw) * 8))", "demo height formula")
const demoH = (vw, svh) => Math.min(svh, Math.max(440, (720 - vw) * 8))
assert.equal(demoH(674, 420), 420, "fills 21st's 674 x 420 frame")
assert.ok(demoH(674, 2000) <= 440 && demoH(1440, 900) === 440, "never taller than 440 on wide frames")
assert.equal(demoH(390, 844), 844, "fills a phone")
assert.match(demo, /from "@\/components\/ui\/dusk-crt-auth"/, "demo imports the installed path")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments")
assert.ok(Buffer.byteLength(src) < 200 * 1024, "21st rejects component files over 200 kB")

const imports = [...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1])
const deps = { ...pkg.dependencies, ...pkg.devDependencies }
for (const i of imports) assert.ok(i === "react" || deps[i], "undeclared import " + i)
assert.deepEqual(imports, ["react"], "the component needs nothing but react")

// Own palette; never the host's text colour.
assert.match(src, /color: INK, fontFamily: FONT/, "root sets its own text colour and font")
assert.doesNotMatch(src, /\b(text|bg)-foreground\b|getComputedStyle/, "never inherit host colours")

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt, src.indexOf("\n\n", cssAt))
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
for (const m of css.matchAll(/"([^"{}@]+)\{/g)) {
  const sel = m[1].trim()
  if (!sel || /^(from|to|\d)/.test(sel)) continue
  for (const part of sel.split(",")) assert.ok(part.trim().startsWith(".dca-"), "unscoped selector " + part)
}
assert.match(css, /\.dca-root img\{[^}]*max-width:none/, "images override Preflight's max-width")
assert.match(css, /container:dca\/size/, "root is the size container")
assert.match(css, /overflow:clip/, "focus can never scroll the root")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)/, "CSS honours reduced motion")
assert.match(src, /prefers-reduced-motion: reduce/, "JS honours reduced motion")
assert.match(src, /new IntersectionObserver/, "parallax stops off screen")
assert.match(css, /@container dca \(max-width:767px\) and \(max-aspect-ratio:1\/1\) and \(min-height:700px\)\{[^}]*\}[^@]*\.dca-win\{display:block\}/, "phones in portrait with room stack the form over the scene")
assert.match(css, /@container dca \(max-width:659px\)\{[^@]*\.dca-win\{display:none\}/, "narrow and short: the form alone")
assert.ok(css.indexOf("(max-width:659px)") < css.indexOf("(min-height:700px)"), "the stacked rule comes after, so it wins when both match")
assert.match(css, /@container dcc \(max-width:200px\)\{\.dca-soc>span\{display:none\}\}/, "narrow columns keep the social buttons inside")
for (const v of (css.match(/var\(--[\w-]+/g) || []).map((s) => s.slice(4))) assert.ok(v.startsWith("--dca-"), "only its own variables: " + v)
// Base transforms survive: the monitor's centring and its parallax live on different elements.
assert.match(css, /\.dca-crt\{[^}]*transform:translateX\(-50%\)/, "monitor centred by its own element")
assert.match(css, /\.dca-crt-in\{[^}]*var\(--dca-px\)/, "parallax on the inner wrapper")

// Images come from the deployed site, at the slug's own folder, and exist in dev/public.
assert.ok(src.includes('export const SITE = "https://kedhar-components.pages.dev/dusk-crt-auth/"'), "assets live on the site")
const pub = readdirSync(new URL("../dev/public/" + slug + "/", import.meta.url))
for (const f of ["hills.webp", "crt.webp"]) { assert.ok(src.includes('"' + f + '"'), "uses " + f); assert.ok(pub.includes(f), "missing dev/public asset " + f) }

// --- a real, accessible form ---------------------------------------------
assert.match(src, /<label htmlFor=\{id\(k\)\} className="dca-sr">/, "every text field has a label")
assert.match(src, /type="email"|"email", "Email address", "email"/, "email input")
assert.match(src, /aria-invalid=\{err \? true : undefined\}/, "invalid fields are marked")
assert.match(src, /aria-describedby=\{err \? id\(k \+ "-err"\) : undefined\}/, "errors are linked to their field")
assert.match(src, /aria-label="Show password" aria-pressed=\{showPw\}/, "password toggle is a pressed-state button")
assert.match(src, /aria-busy=\{busy \|\| undefined\}/, "busy while submitting")
assert.match(src, /aria-live="polite"/, "mode and status changes are announced")
assert.match(src, /toggleAttribute\("inert", phase === "out"\)/, "the leaving form takes no focus")
assert.match(src, /titleRef\.current\.focus\(\{ preventScroll: true \}\)/, "focus moves to the new heading")
assert.match(src, /aria-label=\{"Continue with " \+ s\.label\}/, "social buttons are named")
assert.match(src, /onSocial\(s\.id\)/, "social callbacks fire with the provider")
assert.match(src, /type="submit"/, "the main button submits")

// No words, marks or names from the reference.
// One pattern per string in the reference shot (even short echoes count).
const REFERENCE = [/\bBTR\b/i, /bitcoin/i, /treasury/i, /\breserve\b/i, /grow your share/i, /enter email/i, /create password/i, /create account/i, /i agree to the terms/i, /or sign up (via|with)/i, /already have an account/i, /create your \w+ account/i]
for (const re of REFERENCE) assert.doesNotMatch(src + demo + readme, re, "lifted from the reference: " + re)

// --- validation, run for real ---------------------------------------------
const lift = (name) => {
  const m = src.match(new RegExp("// #region " + name + "\\n([\\s\\S]*?)// #endregion"))
  assert.ok(m, name + " region present")
  return stripTypeScriptTypes(m[1]).replace(/export /g, "")
}
const { validateAuth } = new Function(lift("validate") + "\nreturn { validateAuth }")()
const ok = { name: "Ada", email: "ada@example.com", password: "longenough", terms: true }
assert.deepEqual(validateAuth("signup", ok), {})
assert.deepEqual(validateAuth("login", { ...ok, name: "", terms: false, password: "x" }), {}, "log in needs no name, terms or length")
assert.deepEqual(Object.keys(validateAuth("signup", { name: " ", email: "", password: "", terms: false })).sort(), ["email", "name", "password", "terms"])
assert.equal(validateAuth("signup", { ...ok, email: "ada@example" }).email, "Invalid email")
assert.equal(validateAuth("signup", { ...ok, email: "a b@example.com" }).email, "Invalid email")
assert.equal(validateAuth("signup", { ...ok, password: "short" }).password, "8+ characters")
assert.equal(validateAuth("login", { ...ok, email: "  ada@example.com  " }).email, undefined, "surrounding spaces are fine")

// --- the switch timeline ---------------------------------------------------
const T = new Function(lift("timeline") + "\nreturn { SWITCH, exitEnds, enterStarts }")()
// Most items in one mode: heading, subline, 3 fields + terms row = indices 0..5.
const MAX = 6
assert.ok(Math.max(...T.exitEnds(MAX)) <= T.SWITCH.swap, "every outgoing item is gone before the swap")
assert.ok(Math.min(...T.enterStarts(MAX)) >= T.SWITCH.swap + 40, "incoming items wait until after the swap")
for (const [a, b] of [[T.exitEnds(MAX), "exit"], [T.enterStarts(MAX), "enter"]]) for (let i = 1; i < a.length; i++) assert.ok(a[i] > a[i - 1], b + " is staggered")
// The monitor is dark across the swap: dark from 48% to 58% of its animation.
assert.ok(T.SWITCH.screen * 0.48 <= T.SWITCH.swap && T.SWITCH.swap <= T.SWITCH.screen * 0.58, "the screen message changes while the screen is dark")
assert.match(css, /48%\{transform:scale\(0,\.02\);opacity:0\}58%\{transform:scale\(1,\.02\);opacity:0\}/, "screen keyframes keep the dark window")
// Never snappy: every beat is at least 180 ms, and the whole switch finishes in under 1.3 s.
assert.ok(T.SWITCH.exitDur >= 180 && T.SWITCH.enterDur >= 300 && T.SWITCH.height >= 250)
assert.ok(Math.max(...T.enterStarts(MAX)) + T.SWITCH.enterDur < 1300)

console.log(slug + ": ok")
