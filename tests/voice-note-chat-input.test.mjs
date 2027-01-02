// Runnable check for components/voice-note-chat-input: the state machine with
// its undo, the imitated speech, fitting a note to folds, and the install-safety rules.
// Run: node tests/voice-note-chat-input.test.mjs
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { stripTypeScriptTypes } from "node:module"

const read = (f) => readFileSync(new URL("../components/voice-note-chat-input/" + f, import.meta.url), "utf8")
const src = read("voice-note-chat-input.tsx")
const core = src.slice(src.indexOf("// #region core"), src.indexOf("// #endregion core"))
assert.ok(core.length > 500, "core region missing")
const { reduce, speechLevel, makeSpeech, resample, foldCount, clock, MIN_SECONDS, UNDO_MS, DRAFT } = await import(
  "data:text/javascript," + encodeURIComponent(stripTypeScriptTypes(core))
)

const rest = { phase: "idle", playing: null, bin: null }
const run = (...as) => as.reduce(reduce, rest)
const finish = { type: "finish", seconds: 4 }
const cancel = { type: "cancel", seconds: 4 }
const t = (type) => ({ type })

// the whole job
assert.equal(run(t("start")).phase, "rec")
assert.equal(run(t("start"), t("toggle")).phase, "paused")
assert.equal(run(t("start"), t("toggle"), t("toggle")).phase, "rec")
assert.equal(run(t("start"), finish).phase, "review")
assert.equal(run(t("start"), t("toggle"), finish).phase, "review", "finish works while paused")
assert.deepEqual(run(t("start"), finish, t("send")), rest)
assert.deepEqual(run(t("start"), finish, t("toggle"), t("send")), rest, "sending stops the preview")
for (const path of [[t("start")], [t("start"), t("toggle")], [t("start"), finish], [t("start"), finish, t("toggle")]])
{
  const before = run(...path)
  const gone = reduce(before, cancel)
  assert.deepEqual(gone, { ...rest, bin: before.phase }, "remembers the state it was thrown away in")
  // undo returns to that state, silent
  assert.deepEqual(reduce(gone, t("undo")), { ...rest, phase: before.phase })
  // and can be done again
  assert.deepEqual([cancel, t("undo"), cancel].reduce(reduce, before), gone)
  // the offer ends when it runs out, and when the next recording starts
  assert.deepEqual(reduce(gone, t("forget")), rest)
  assert.equal(reduce(gone, t("start")).bin, null)
  assert.equal(reduce(reduce(gone, t("start")), t("undo")).phase, "rec")
}
assert.equal(run(t("start"), { type: "cancel", seconds: MIN_SECONDS / 2 }).bin, null, "a slip of the finger is not worth an undo")
assert.ok(UNDO_MS >= 5000 && UNDO_MS <= 7000)

// presses that make no sense change nothing, by identity
assert.equal(reduce(rest, finish), rest)
assert.equal(reduce(rest, t("send")), rest)
assert.equal(reduce(rest, t("toggle")), rest)
assert.equal(reduce(rest, cancel), rest)
assert.equal(reduce(rest, t("undo")), rest)
assert.equal(reduce(rest, t("forget")), rest)
const rec = run(t("start"))
assert.equal(reduce(rec, t("start")), rec)
assert.equal(reduce(rec, t("send")), rec)
assert.equal(reduce(rec, { type: "finish", seconds: MIN_SECONDS / 2 }), rec, "a double press keeps recording")
assert.equal(reduce(rec, { type: "play", id: "m1" }), rec, "nothing plays into a recording")

// one note plays at a time, and recording silences it
const playing = run({ type: "play", id: "a" })
assert.equal(playing.playing, "a")
assert.equal(reduce(playing, { type: "play", id: "b" }).playing, "b")
assert.equal(reduce(playing, { type: "play", id: "a" }).playing, null)
assert.equal(reduce(playing, t("start")).playing, null)
assert.equal(run(t("start"), finish, t("toggle")).playing, DRAFT)

// speech: in range, loud and quiet, with pauses
const long = makeSpeech(20, 7)
assert.equal(long.length, 120)
assert.ok(long.every((v) => v >= 0 && v <= 1))
assert.ok(Math.max(...long) > 0.6 && long.filter((v) => v < 0.08).length > 4)
assert.equal(speechLevel(1.23, 4), speechLevel(1.23, 4))

// fitting
assert.deepEqual(resample([], 3), [0, 0, 0])
assert.equal(resample(long, 30).length, 30)
assert.equal(Math.max(...resample(long, 30)), Math.max(...long), "the loudest word survives")
assert.ok(resample([0.5], 9).every((v) => v === 0.5))
for (const seed of [1, 2, 3, 5, 9]) {
  const minute = resample(makeSpeech(60, seed), 20)
  assert.ok(Math.min(...minute) < 0.62 * Math.max(...minute), "a minute of speech still has a shape")
}
assert.ok(resample(new Array(300).fill(0.4), 20).every((v) => Math.abs(v - 0.4) < 1e-9), "an even note stays even")
for (const w of [220, 330, 440]) for (const n of [1, 6, 40, 400]) {
  const pitch = w / foldCount(n, w)
  assert.ok(pitch > 12 && pitch < 19, `fold pitch ${pitch}`)
}
assert.equal(clock(0), "0:00")
assert.equal(clock(65.9), "1:05")

// every way of starting over clears the offer, and its timer dies with the component
assert.equal(src.match(/^    letGo\(\)$/gm).length, 2, "a new recording and a sent message both end the offer")
assert.ok(src.match(/clearTimeout\(eng\.binTimer\)/g).length >= 3)
// the main button has one fixed size and no state moves it
const spoolRules = [...src.matchAll(/^.*\.vnc-spool\b[^{]*\{([^}]*)\}/gm)].filter((m) => !/vnc-hub/.test(m[0]))
assert.equal(spoolRules.length, 1)
assert.ok(/flex:none;width:60px;height:60px/.test(spoolRules[0][1]) && !/transform|margin|translate/.test(spoolRules[0][1]))

// install safety
const css = src.slice(src.indexOf("const CSS = `") + 13, src.indexOf("`\n", src.indexOf("const CSS = `") + 13))
assert.ok(!css.includes("${") && !css.includes("@import"))
assert.ok(!/(^|\n)\s*(\*|body|html|:root)\s*[{,]/.test(css), "no global resets")
assert.ok(!/h-full/.test(src))
assert.deepEqual([...src.matchAll(/^import .* from "([^"]+)"/gm)].map((m) => m[1]), ["react"])
assert.ok(css.includes("prefers-reduced-motion:reduce"))
assert.ok(!/getUserMedia|AudioContext/.test(src), "never asks for the microphone")
assert.ok(read("demo.tsx").includes('from "@/components/ui/voice-note-chat-input"'))
console.log("voice-note-chat-input: ok")
