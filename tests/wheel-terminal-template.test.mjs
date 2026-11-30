// Runnable check for components/wheel-terminal-template: the boot timeline, the shell's script player, the wheel,
// the face data and the chart generators, plus the install-safety rules.
// Run: node tests/wheel-terminal-template.test.mjs
//
// What breaks silently here: a CSS selector that leaks out of .wt-root, a percentage height, a picture the component
// asks for that was never put in dev/public, a boot phase that overlaps the next one (two things typing at once),
// a face grid that lost cells, or copy that names the reference.
import assert from "node:assert/strict"
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const slug = "wheel-terminal-template"
const dir = new URL("../components/" + slug + "/", import.meta.url)
const file = new URL(slug + ".tsx", dir)
const src = readFileSync(file, "utf8").replace(/\r\n/g, "\n")
const demo = readFileSync(new URL("demo.tsx", dir), "utf8")
const readme = readFileSync(new URL("README.md", dir), "utf8")

// ---- install safety -------------------------------------------------------
const imports = [...src.matchAll(/^import .*?from ["']([^"']+)["']/gm)].map((m) => m[1])
assert.deepEqual(imports, ["react"], "react is the only import")
assert.deepEqual(readdirSync(dir).sort(), ["README.md", "demo.tsx", slug + ".tsx"].sort(), "folder holds only the publishable files")
assert.ok(statSync(file).size < 200_000, "under 21st's 200 kB component limit: " + statSync(file).size)
const ts = readFileSync(new URL("../tsconfig.json", import.meta.url), "utf8")
assert.ok(ts.includes('"@/components/ui/' + slug + '": ["./components/' + slug + "/" + slug + '.tsx"]'), "tsconfig paths line")
const tpl = JSON.parse(readFileSync(new URL("../scripts/templates.json", import.meta.url), "utf8"))
assert.equal(tpl.templates.filter((t) => t.slug === slug).length, 1, "listed once in scripts/templates.json")

assert.match(demo, /from "@\/components\/ui\/wheel-terminal-template"/, "demo imports the installed path")
assert.match(src, /height = "100svh"/, "height defaults to a definite length")
assert.match(src, /"--hi": th\[7\],\n\s+height, \.\.\.style,/, "the root takes the height prop")
assert.doesNotMatch(src, /\bh-full\b/, "no h-full")
assert.doesNotMatch(src + demo, /use(Ref|State|Memo|Callback|Reducer|Context)</, "no generic hook type arguments (they hang the 21st CLI)")
assert.doesNotMatch(src, /__tl|console\.log|debugger/, "no debug handles left in")
const urls = [...(src + demo).matchAll(/https?:\/\/[^"'\s)]+/g)].map((m) => m[0])
assert.deepEqual([...new Set(urls)], ["https://kedhar-components.pages.dev/wheel-terminal-template/"], "the only URL is the pictures' base")
assert.match(src, /prefers-reduced-motion: reduce/, "reduced motion is read at runtime and skips the boot")
assert.match(src, /email = "kedhareswer\.12110626@gmail\.com"/, "his email is the default")
for (const bad of [/pavan/i, /alby/i, /lightning browser/i, /bitcoin/i, /circuitverse/i]) {
  assert.doesNotMatch(src + readme, bad, "no reference identifiers: " + bad)
}

// every picture the component asks for exists locally (the dev server serves dev/public in place of the site)
const pics = [...new Set([...src.matchAll(/image: "([a-z0-9-]+\.webp)"/g)].map((m) => m[1]))]
assert.deepEqual(pics, ["talk-1.webp", "talk-2.webp", "talk-3.webp"], "the talk photos")
for (const p of pics) assert.ok(existsSync(new URL("../dev/public/" + slug + "/" + p, import.meta.url)), "missing dev/public/" + slug + "/" + p)
for (const m of ["cover.png", "thumb.webp"]) assert.ok(existsSync(new URL("../media/" + slug + "/" + m, import.meta.url)), "missing media/" + slug + "/" + m)

const cssAt = src.indexOf("const CSS =")
const css = src.slice(cssAt).replace(/"\s*\+\s*\n\s*(\/\/[^\n]*\n\s*)*"/g, "")
assert.doesNotMatch(css, /`|\$\{|@import/, "no backticks, ${ or @import in the CSS string")
assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{/, "CSS honours reduced motion")
assert.match(css, /@media \(hover:hover\) and \(pointer:fine\)\{/, "hover effects only where a mouse can hover")
assert.match(css, /\.wt-root img\{max-width:none/, "guards Preflight's img max-width")
assert.match(css, /\.wt-root\{--g:[^}]*width:100%;/, "the root claims the full width: 21st centres demos in a flex box")
assert.match(css, /\.wt-root :where\(a,button\)\{/, "link/button reset is wrapped in :where()")
assert.doesNotMatch(css, /\.wt-root (a|button|h1|h2|p|ul|li)[,{]/, "no bare element resets")
assert.match(src, /<img src=\{base \+ tk\.image\}[^>]*width=\{640\} height=\{482\}/, "photos carry explicit width and height")
let rules = 0
const body = css.replace(/^const CSS =\s*"/, "").replace(/"\s*\+\s*MONO\s*\+\s*"/g, "mono")
for (const m of body.matchAll(/(?<=^|[{}"])\s*([^{}"]+?)\s*\{/g)) {
  const sel = m[1].trim()
  if (sel.startsWith("@") || /^(from|to|\d)/.test(sel)) continue
  rules++
  assert.ok(sel.split(/,(?![^(]*\))/).every((x) => /^\.wt-/.test(x.trim())), "unscoped selector: " + sel)
}
assert.ok(rules >= 150, "the scope check saw real rules, saw " + rules)

// ---- the timeline region ---------------------------------------------------
const start = src.indexOf("// #region timeline")
const end = src.indexOf("// #endregion", start)
assert.ok(start > -1 && end > start, "region markers")
const names = ["T", "bootAt", "typed", "portalSize", "scriptPlan", "scriptAt", "scriptEnd", "scriptKey", "wheelOffset", "ridges", "tree", "calendar", "tokenize", "FACE", "FACE_W", "FACE_H", "FACE_RAMP", "FACE_MARKS", "CODE", "COMMENT", "COMMENT_AT", "wheelStep", "parseCmd", "complete", "calDay", "DIRS", "THEME_IDS"]
const mod = await import("data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(src.slice(start, end)) + "\nexport { " + names.join(", ") + " }"))
const { wheelStep, parseCmd, complete, calDay, DIRS, THEME_IDS, T, bootAt, typed, portalSize, scriptPlan, scriptAt, scriptEnd, scriptKey, wheelOffset, ridges, tree, calendar, tokenize, FACE, FACE_W, FACE_H, FACE_RAMP, FACE_MARKS, CODE, COMMENT, COMMENT_AT } = mod

// boot phases run in order and never overlap
const order = ["cmd", "lines", "insert", "comment", "esc", "faceCmd", "faceIn", "faceHold", "faceOut", "faceGone", "split", "splitIn", "splitDone", "fade", "portal", "portalEnd", "os"]
for (let i = 1; i < order.length; i++) assert.ok(T[order[i]] >= T[order[i - 1]], order[i] + " after " + order[i - 1])
assert.ok(T.cmd + "nvim ~/kedhar/desk.tsx".length * T.cmdStep < T.lines, "the shell command finishes before the file opens")
assert.ok(T.comment + COMMENT.trim().length * T.commentStep < T.esc, "the comment is typed out before esc")
assert.ok(T.faceCmd + ":!./face --track".length * T.faceCmdStep < T.faceIn, "the face command is typed before the face forms")
assert.ok(T.split + ":vsplit README.md".length * T.splitStep < T.splitIn, "the split command is typed before the split opens")
assert.ok(T.os - T.portalEnd >= 100, "a beat of black between the portal and the desktop")

assert.equal(typed("abc", 0, 100, 10), "", "nothing before the start")
assert.equal(typed("abc", 125, 100, 10), "ab")
assert.equal(typed("abc", 1e6, 100, 10), "abc", "never past the end")

let b = bootAt(0)
assert.equal(b.shell, "", "the shell prompt is empty at first")
assert.equal(b.lines, 0)
b = bootAt(T.lines - 200)
assert.equal(b.shell, "nvim ~/kedhar/desk.tsx", "the command sits complete before the file opens")
assert.equal(b.key, "enter", "and the hands press enter")
b = bootAt(T.lines + 10 * T.lineStep)
assert.equal(b.shell, null, "the shell gives way to vim")
assert.ok(b.lines > 5 && b.lines < CODE.length, "the file streams in line by line")
b = bootAt(T.insert + 50)
assert.equal(b.mode, "INSERT")
assert.equal(b.cmdline, "-- INSERT --")
b = bootAt(T.comment + 5 * T.commentStep + 1)
assert.equal(b.comment, "// i ", "the comment is typed character by character")
assert.equal(b.key, " ", "and the hands press each key")
assert.equal(bootAt(T.esc + 50).mode, "NORMAL")
assert.equal(bootAt(T.esc + 50).key, "esc")
assert.equal(bootAt(T.faceIn - 1).face, 0, "no face before the command runs")
assert.equal(bootAt((T.faceHold + T.faceOut) / 2).face, 1, "the face holds")
assert.equal(bootAt(T.faceGone).face, 0, "and is gone before the split")
assert.equal(bootAt(T.splitIn - 1).split, 0)
assert.equal(bootAt(T.splitDone).split, 1)
assert.equal(bootAt(T.portal - 1).portal, -1, "no portal before the fade ends")
assert.equal(bootAt(T.portal - 1).fade > 0.9, true, "the editor has faded by the time the portal opens")
assert.equal(bootAt(T.portalEnd).portal, 1)
assert.ok(COMMENT_AT > 0 && COMMENT_AT < CODE.length, "the comment lands inside the file")

// the portal starts small and ends past every corner, and only grows
const W = 1440, H = 900
let last = 0
for (let k = 0; k <= 1.0001; k += 0.05) {
  const { rx, ry } = portalSize(k, W, H)
  assert.ok(rx >= last - 1e-9, "the portal never shrinks")
  last = rx
}
assert.ok(portalSize(0, W, H).rx < W * 0.25, "it opens small")
const endp = portalSize(1, W, H)
assert.ok((W / 2) ** 2 / endp.rx ** 2 + (H / 2) ** 2 / endp.ry ** 2 > 1 === false, "it ends covering every corner")

// the shell: commands type, outputs stream, nothing starts before the previous step ends
const steps = [{ c: "whoami" }, { o: "bio", n: 4 }, { c: "ls" }]
const plan = scriptPlan(steps)
for (let i = 1; i < plan.length; i++) assert.ok(plan[i].start >= plan[i - 1].start + plan[i - 1].dur, "step " + i + " waits for the previous one")
assert.deepEqual(scriptAt(steps, -1), [-1, -1, -1], "nothing before the start")
assert.deepEqual(scriptAt(steps, 1e9), [6, 4, 2], "everything when done")
const mid = scriptAt(steps, plan[1].start + 1)
assert.equal(mid[0], 6, "the command is complete once its output starts")
assert.equal(mid[1], 1, "the output starts with its first line")
assert.equal(mid[2], -1)
assert.equal(scriptEnd(steps), plan[2].start + plan[2].dur)
assert.equal(scriptKey(steps, 1), "w", "the hands press the first letter")
assert.equal(scriptKey(steps, plan[0].start + plan[0].dur - 10), "enter", "and enter after the command")
assert.equal(scriptKey(steps, plan[1].start + 10), "", "nothing while output streams")

// the wheel wraps the short way round
assert.equal(wheelOffset(0, 0, 5), 0)
assert.equal(wheelOffset(4, 0, 5), -1, "the last card sits above the first")
assert.equal(wheelOffset(1, 4, 5), 2)
assert.equal(wheelOffset(2, 0, 5), 2)
for (let i = 0; i < 5; i++) for (let p = 0; p < 5; p++) assert.ok(Math.abs(wheelOffset(i, p, 5)) <= 2.5)

// the face: a full grid of base-36 levels, a dark background and a bright centre
assert.equal(FACE.length, FACE_W * FACE_H, "the face grid is complete")
assert.match(FACE, /^[0-9a-z]+$/, "only base-36 levels")
const lv = (x, y) => parseInt(FACE[y * FACE_W + x], 36)
assert.ok(lv(1, FACE_H - 1) + lv(FACE_W - 2, 1) < 6, "corners are dark (black backdrop)")
let centre = 0
for (let y = 18; y < 30; y++) for (let x = 40; x < 72; x++) centre += lv(x, y)
assert.ok(centre / (12 * 32) > 14, "the face itself is bright")
assert.equal(FACE_RAMP.length >= 6, true, "a light-to-heavy glyph ramp")
for (const m of FACE_MARKS) assert.ok(m[1] >= 0 && m[2] >= 0 && m[1] + m[3] <= 1 && m[2] + m[4] <= 1, "tracker box inside the face: " + m[0])
const codeChars = new Set(CODE.join(""))
for (const g of FACE_RAMP.join("")) assert.ok(codeChars.has(g), "ramp glyph comes from the code: " + g)

// chart generators are deterministic and bounded
assert.deepEqual(ridges(1, 4, 8), ridges(1, 4, 8), "ridges are seeded")
const mask = Array.from({ length: 4 }, (_, y) => Array.from({ length: 8 }, (_, x) => (x > 2 && x < 5 ? 1 : 0)))
const shaped = ridges(1, 4, 8, mask)
assert.ok(shaped[1][3] > shaped[1][0] + 0.4, "the monogram mask raises its ridges")
for (const row of shaped) for (const v of row) assert.ok(v >= 0 && v <= 1.2)
const tr = tree(783, 58, 214)
assert.ok(tr.segs.length > 60 && tr.segs.length <= 262, "a root system of sensible size: " + tr.segs.length)
assert.ok(tr.tips > 10 && tr.forks > 10)
for (const sg of tr.segs) assert.ok(sg.t0 >= 0 && sg.t1 <= 1.0000001 && sg.t1 > sg.t0, "grow windows normalised")
const cal = calendar(2026, 47)
assert.equal(cal.length, 47 * 7)
assert.ok(cal.every((v) => v >= 0 && v <= 4))

// the highlighter keeps every character and labels what it can
const line = '  const eye = useEye({ track: "pointer" }) // hi'
const toks = tokenize(line)
assert.equal(toks.map((t) => t[1]).join(""), line, "tokens rebuild the line")
assert.ok(toks.some((t) => t[0] === "k" && t[1] === "const"))
assert.ok(toks.some((t) => t[0] === "s" && t[1] === '"pointer"'))
assert.ok(toks.some((t) => t[0] === "c" && t[1] === "// hi"))
for (const l of CODE) assert.equal(tokenize(l).map((t) => t[1]).join(""), l, "round-trips: " + l)

// the wheel: a fling glides, slows, then springs onto a whole card without a big overshoot
for (const v0 of [0.05, 0.12, 0.3, -0.2]) {
  let st = { pos: 0, vel: v0, target: null, settled: false }
  let n = 0
  let peak = 0
  while (!st.settled && n < 600) { st = wheelStep(st.pos, st.vel, st.target); if (st.target !== null) peak = Math.max(peak, Math.abs(st.pos - st.target)); n++ }
  assert.ok(st.settled, "settles from vel " + v0)
  assert.equal(st.pos, Math.round(st.pos), "lands on a whole card")
  assert.ok(Math.sign(st.pos) === Math.sign(v0) || st.pos === 0, "lands in the fling direction")
  assert.ok(n < 160, "settles in under ~2.7 s at 60 fps: " + n)
}
let sp = { pos: 0, vel: 0, target: 1, settled: false }
let over = 0
for (let i = 0; i < 200 && !sp.settled; i++) { sp = wheelStep(sp.pos, sp.vel, sp.target); over = Math.max(over, sp.pos - 1) }
assert.ok(sp.settled && over < 0.06, "a click springs onto the card with little overshoot: " + over.toFixed(3))
const mouseNotch = 100 * 0.0011
let fl = { pos: 0, vel: mouseNotch, target: null, settled: false }
for (let i = 0; i < 400 && !fl.settled; i++) fl = wheelStep(fl.pos, fl.vel, fl.target)
assert.equal(fl.pos, 1, "one mouse notch turns exactly one card")

// the shell
const THEMES_SRC = [...src.matchAll(/\{ id: "([a-z]+)", label: "/g)].map((m) => m[1])
assert.deepEqual(THEME_IDS, THEMES_SRC, "the shell knows every palette")
assert.equal(parseCmd("").kind, "empty")
assert.equal(parseCmd("help").kind, "help")
assert.deepEqual([parseCmd("cd talks/").kind, parseCmd("cd talks/").dir], ["cd", 3])
assert.deepEqual([parseCmd("cd ~/work").kind, parseCmd("cd ~/work").dir], ["cd", 4])
assert.equal(parseCmd("cd").dir, 0, "bare cd goes home")
assert.equal(parseCmd("cd nowhere").dir, -1)
assert.deepEqual([parseCmd("stack").kind, parseCmd("stack").dir], ["cd", 2], "a folder name on its own opens it")
assert.equal(parseCmd("whoami").kind, "whoami", "whoami prints, not navigates")
assert.equal(parseCmd("theme Circuit").theme, 1)
assert.equal(parseCmd(":colorscheme paper").theme, 5)
assert.equal(parseCmd("theme").theme, -1)
assert.equal(parseCmd("contact").kind, "mail")
assert.equal(parseCmd("vim").kind, "boot")
assert.equal(parseCmd("echo hi there").arg, "hi there")
assert.deepEqual([parseCmd("rm -rf /").kind, parseCmd("rm -rf /").arg], ["unknown", "rm"])
assert.equal(complete("he").line, "help ", "unique completion adds a space")
assert.deepEqual(complete("th"), { line: "theme", hits: ["theme", "themes/"] }, "ambiguous: common prefix plus candidates")
assert.equal(complete("cd ta").line, "cd talks/", "folders complete with a slash")
assert.equal(complete("theme lil").line, "theme lilac ")
assert.deepEqual(complete("theme li").hits.sort(), ["lightning", "lilac"])
assert.deepEqual(complete("zz"), { line: "zz", hits: [] }, "no match leaves the line alone")
for (const d of DIRS) assert.ok(src.includes('dir: "' + d), "shell folder exists on the wheel: " + d)

// calendar readout: the first column is the Monday before 1 Jan 2026
assert.equal(calDay(0, 3, 0), "Thu Jan 1 · 0 commits")
assert.equal(calDay(10, 2, 2).startsWith("Wed Mar 11"), true)
assert.match(calDay(4, 0, 1), /· 1 commit$|· \d+ commits$/)

// ---- README ---------------------------------------------------------------
assert.match(readme, /\| `height` \| `"100svh"` \|/, "README documents the height prop")
assert.match(readme, /Reduced motion/)
assert.match(readme, /`help`/, "README lists the shell commands")

console.log("wheel-terminal-template: ok")
