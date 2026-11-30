"use client"

import * as React from "react"

/* Wheel Terminal — a one-screen portfolio for Kedhareswer that behaves like his own machine.
   It boots into vim: a shell types the command, the file streams in and a comment gets typed into it.
   Then `:!./face --track` rearranges the code's own characters into his face. The face dissolves,
   the editor splits, and everything falls into a portal: a black ellipse ringed with light streaks
   that swallows the screen. Behind it the desktop builds itself: a wheel of folders on the left
   (scroll it, drag it, click a card or use the arrow keys), a fish shell that types each folder's
   commands and streams the output, a point-cloud eye that tracks the pointer down a dashed leader,
   and two wireframe hands that light whichever key is being pressed, by the page or by you.
   With reduced motion there is no boot, no typing and no tracking: you get the finished desktop. */

const BASE = "https://kedhar-components.pages.dev/wheel-terminal-template/"

export type WheelTerminalTemplateProps = {
  /** Height of the whole screen. A definite length, never a percentage. */
  height?: string
  name?: string
  handle?: string
  domain?: string
  monogram?: string
  email?: string
  githubHref?: string
  /** Play the boot sequence (vim, face, portal) before the desktop. */
  playIntro?: boolean
  /** When nobody touches it, a ghost pointer steers the wheel through every folder. */
  autoTour?: boolean
  /** Where talk-1.webp … talk-3.webp live. */
  assetBase?: string
  className?: string
  style?: React.CSSProperties
}

/* ---------------------------------------------------------------- content */

const BIO = [
  "Design engineer. I build interactive components and",
  "one-page templates, and publish them in the open.",
  "Motion, type and interfaces that feel alive are my",
  "favourite problems. Work below is placeholder: Client 1-3.",
]

const LANGS: [string, number][] = [
  ["TypeScript", 42], ["CSS", 18], ["JavaScript", 12], ["Python", 8],
  ["GLSL", 5], ["Shell", 4], ["HTML", 3], ["Swift", 1],
]

const TOOLS: [string, number][] = [
  ["React", 64], ["Tailwind", 51], ["GSAP", 22], ["Three.js", 9],
  ["Vite", 40], ["Next.js", 18], ["Figma", 30], ["Blender", 4],
  ["Node", 26], ["Canvas", 15], ["Cloudflare", 7], ["Git", 61],
]

type Talk = { date: string; title: string; where: string; note: string; image: string }
const TALKS: Talk[] = [
  { date: "Nov 2025", title: "Motion that explains", where: "Client 1 dev summit · Hyderabad", note: "Why scroll-linked scenes need eased input and staggered exits.", image: "talk-1.webp" },
  { date: "Jun 2025", title: "Panel: design engineering", where: "Client 2 conf · Bengaluru", note: "Small teams, one file per component, shipping without a design system.", image: "talk-2.webp" },
  { date: "Feb 2025", title: "Components that survive install", where: "Client 3 meetup · Remote", note: "Everything that breaks when your code leaves your repo.", image: "talk-3.webp" },
]

type Role = { from: string; to: string; role: string; org: string; where: string; note: string }
const WORK: Role[] = [
  { from: "03/2025", to: "present", role: "Design engineer", org: "Client 1", where: "Remote", note: "Motion system and component library for a product dashboard." },
  { from: "06/2024", to: "02/2025", role: "Frontend developer", org: "Client 2", where: "Hyderabad", note: "Marketing site and an interactive product tour." },
  { from: "08/2023", to: "05/2024", role: "UI engineer", org: "Client 3", where: "Remote", note: "A design-system starter kit, from tokens to docs." },
]

type Theme = { id: string; label: string; v: [string, string, string, string, string, string, string, string] }
// bg, fg, dim, faint, acc (keywords), acc2 (strings), acc3 (numbers + links), hi (badges)
const THEMES: Theme[] = [
  { id: "blackmoney", label: "Blackmoney", v: ["#050505", "#ebe6da", "#8d897f", "#2a2926", "#d9c58f", "#a9c99b", "#ee8e6c", "#f1e7c2"] },
  { id: "circuit", label: "Circuit", v: ["#03090a", "#d6f2ec", "#6d958f", "#15302c", "#4fe3c3", "#7fd3f7", "#f1c65c", "#4fe3c3"] },
  { id: "lightning", label: "Lightning", v: ["#0a0904", "#f4edd2", "#958c6a", "#2f2a18", "#f6c619", "#f39b0b", "#fb8f3c", "#f6c619"] },
  { id: "ember", label: "Ember", v: ["#0b0504", "#f3e2da", "#987e75", "#35211b", "#fa7450", "#fbbd78", "#f2506a", "#fa7450"] },
  { id: "lilac", label: "Lilac", v: ["#07050b", "#e9e3f6", "#8d85a4", "#262035", "#b89eff", "#f0acfc", "#95c6fd", "#b89eff"] },
  { id: "paper", label: "Paper", v: ["#f2f0e8", "#1a1916", "#6a665c", "#d4d0c4", "#93560f", "#2c6a39", "#b43f1d", "#1a1916"] },
]

type SectionId = "whoami" | "themes" | "stack" | "talks" | "work"
const SECTIONS: { id: SectionId; dir: string }[] = [
  { id: "whoami", dir: "whoami" }, { id: "themes", dir: "themes/" }, { id: "stack", dir: "stack/" },
  { id: "talks", dir: "talks/" }, { id: "work", dir: "work/" },
]

// #region timeline
const CODE = [
  'import { useEffect, useState } from "react"',
  'import { Wheel } from "~/components/wheel"',
  'import { Eye, useEye } from "~/components/eye"',
  'import { Hands } from "~/components/hands"',
  "",
  "export type Dir = { slug: string; label: string }",
  "",
  "export function Desk({ dirs }: { dirs: Dir[] }) {",
  "  const [active, setActive] = useState(0)",
  '  const eye = useEye({ track: "pointer" })',
  "",
  "  useEffect(() => {",
  "    const off = onWheel((d) => setActive(d))",
  "    return off",
  "  }, [])",
  "",
  "  return (",
  '    <main className="grid h-dvh">',
  "      <Wheel items={dirs} active={active} />",
  "      <Shell",
  '        title="fish ~ kedhareswer"',
  '        prompt="kedhar@dev"',
  '        theme="blackmoney"',
  "      />",
  "      <Eye state={eye} />",
  "      <Hands />",
  "    </main>",
  "  )",
  "}",
]
const README = [
  "# kedhareswer.dev",
  "",
  "a desk you can scroll.",
  "",
  "- wheel  scroll or drag",
  "- eye    follows you",
  "- hands  light your keys",
  "- themes six palettes",
  "",
  "placeholder work:",
  "  Client 1, 2 and 3",
]

/* 112 x 56 luminance grid of the portrait (0-9a-z = 36 levels), sampled offline from a ChatGPT render. */
const FACE =
  "000000000000000000000000000000001600034111001422320100000100110003255000000000000000000000000000000000000000000000000000000000000000000000000000330477213202300356663300" +
  "000000000000342200000000000000000000000000000000000000000000000000000000000000000102235675545000000220000033233663000000000100000001230000000000000000000000000000000000" +
  "000000000000000000000000356996842100023200126741354210000000000000000000000000000000000000000000000000000000000000000000000000000000000460013100123102532644545200000000" +
  "002000000000000000000000000000000000000000000000000000000000000000000000000002496744100058520241018796431131001000000000000000000000000000000000200000000000000000000000" +
  "000000000000000000025103a99a5886753433000045651341231002366200000000000000000000120000000000000000000000000000000000000000000000000583597576569ca97553320003268362532000" +
  "0011000000000000000000001420000000000000000000000000000000000000000000044666abcbb720024444200346743ab4720000000000000000000000000000000000001000000000000000000000000000" +
  "0000000000000003bb967960000256631300036789866100000000000000000000000000000000000000000000000000000000000000000000000000000000025a92001000021147940048964321000000000000" +
  "000000000000000000000000000000000000000000000000000000000000000000000004a7476200002010442132579b941200000000000000000024302100000000000000000000000000000000000000000000" +
  "0000000000000003be7566423103200000366aba752001322332346abacdddddedfeda87887667300000000000000000000000000000000000000000000000013a84863003222330016988aa99856a969abeikkj" +
  "ghjjkllmmlllkkifdccbbcb852000000000000000000000000000000000000000000000006947a7100000337abhid99bddbegeciosrpnmklnooonmoooonmlkjigfeeeeecb9202000000000000000000000000000" +
  "00000000000000000bbdd70003203dnssrkfddefgimollrvvutssrrttssrqqqqqppnmlkihhffefedcc70000000000000000000000000000000000000000000000b79c305ba67gotvutsqqqnllnopsvxxwvvvvuvu" +
  "vuutsssrqpponlkjigffffedcca4000000000000000000000000000000000000000000003c58b85446aahlpssrrssrrsstuvwwwwwvuuuuuuvvuutsrrqponnmkjiihggffdbba70000000000000000000000000000" +
  "00000000000000000edc66900227chmqrrrsrsttuvvvvwwxwwvvutuuuvvuttsrrqpoomlkjihgfeddbaa84000000000000000000000000000000000000000000007ec7e9100028ipssrqrstttuuvwxyyyyyxxwvvv" +
  "vvvvuuuuttrqqpomlkjihfedbaa960000000000000000000000000000000000000000000008a9c600018msuusrstsqqstuvvvxyzzzyyzxwwxxxxxwwvutrqnmljhhgedbacdb999600000000000000000000000000" +
  "0000000000000000002hf140024lvvvuttqkfegijklmmnoqsuuxwwwwwxxwwusqlkhca8645542110148aa9a600000000000000000000000000000000000000000000ge23840atvvusmc76888aa85654346dhlnnqt" +
  "uvussojhfa610000000001100027aaa100000000000000000000000000000000000000000006a29956duvuslbegikmooomjgc989abdfijmqssqomkgda753348befhhhgda76338aa3000000000000000000000000" +
  "000000000000000000000372a9btvuqkmopqqssrssqnkifeeffgilptvvtpnib74469cgjkjhihhgec97757bb300000000000000000000000000000000000000000008jmg3a9btvusqqpojhgcfb29324edcehklnqu" +
  "vwurnf969ddehg270005545467899bc5000476000000000000000000000000000000000000eslqwncacvvusrplhd89ivta525esmghkqrqqstutqlfbbgddlrtb2018jf410268abbc8006cb9a00000000000000000" +
  "000000000000000000olpuzyrbgwuussqomllkloqqllkmjhhkopqqrtuvtsohdcbgjiillhedeca96468bccbca03cd81710000000000000000000000000000000003stxzzzwgkxutsstrqqpommnnnmkiiknprrrsuu" +
  "vvusnigeefijigfffec9867abcdddcbc33ffd662000000000000000000000000000000000avrzzxrhanwutstutstutsrrrrrssttuuuuuvuuvvvtojhhhhijklkjhgfffghhhhhfecbc60cgg5630000000000000000" +
  "000000000000000004stzutqndmwuutuvvvwwwxxxxwwvvvwwwvvvuuvvvvurmihghkmmlmmmmmmnnmlkjihedbc606cfc930000000000000000000000000000000000mzwtwzxdjwuuuvwwwxxxxxwwwvwxxxxxvuuuvv" +
  "wwwuspjgfegnopoonnnnnnmnmkjhfecc60656eb000000000000000000000000000000000008yyvuyzmevuvvvwxxxyyyyyyyxxxxxyxuuvvwxyyywtsmiihejpppqppppoonmlkigedcc32604da00000000000000000" +
  "0000000000000000000swwuvurgqvvvvwwxxyyyzyyyyyyyxxwvxyxwwxyxvtojhklidhprqqqqrqpomljhfecbb3547be7000000000000000000000000000000000000dyuwzysijtuvvvvwxyyyyzzyyyyxxxwusnfch" +
  "rsqple535bda9fqsqqqqponljigedcb846bfbd20000000000000000000000000000000000000jzxyyxqjptuvuvvwxxxyyyyyyxxxxxunkpqstpga856756aegipsrqqpoomjigdcdba67dffe8000000000000000000" +
  "000000000000000000001zzyyyxlopsuuuuvvvxwxxyyxxyxxwvtsqopnmjihfc9bdilnoopppoonnkhhfdcca869cefg0000000000000000000000000000000000000000lzzzzwlmppsttuuvvwvvvwwwwutsrpljggj" +
  "idfmhhe667aehikklmlmllkjhedbb976dfgia000000000000000000000000000000000000000006cec56moqqsttuuuuvvvvtronjjihglnpqqmlnmojhfc9788acdeijjkjhgdab9982477300000000000000000000" +
  "0000000000000000000000000000eoqqqrtstttuuuslghigikllljjkjjmjfdbbbaaa866776aghihfdbaaa85000000000000000000000000000000000000000000000000000000lnqrrspqrrsuuqihfda9ccdfhii" +
  "hhgeeddca853227aa88dgfdbaaa9872000000000000000000000000000000000000000000000000000000aonqsrprqqsturnkhhijhjmnoqtutqrtrolheca9bfgeddefdbbaa987600000000000000000000000000" +
  "000000000000000000000000000000dnnorsrrrrqstspnrttsqpooprtrqqpmjgfeddfhjjhgggebbbb87771000000000000000000000000000000000000000000000000000000000dkmopqqqqqstrooqtutsqolji" +
  "fcbb99aa9bbehiihgffdcbaa8666100000000000000000000000000000000000000000000000000000000009jhkmopppoqpnmnpqssssrokhdca97aabdghhhhfecbcba9a875410000000000000000000000000000" +
  "00000000000000000000000000000008tjcgklnooomoqonpqrttttssqoliiiijllkkjhfdcb9999875300000000000000000000000000000000000000000000000000000000000005ttncbgjllmlpommoprsusssr" +
  "qpqqpnjikjkkiggfb76666544800000000000000000000000000000000000000000000000000000000000007tssrja8beggjiimnonpqoqpqppnlllljihggddca7644323699000000000000000000000000000000" +
  "00000000000000000000000000004646sttssoh9569ccfgklkkillmnmljgefiigdcba975321025899700000000000000000000000000000000000000000000000000000000188104rttttsqnhb85566a9dgecefg" +
  "fcdaa9bca7665320002579999600000000000000000000000000000000000000000000000000000004d92003qstttttrplhfca741224355452343433100000013578889895000000000000000000000000000000" +
  "0000000000000000000000004fb70000qsstuttttsolljjihd96420000000000000245566778888895000000000000000000000000000000000000000000000000000004ed961000pstttttttttqpnnnmnnnkheb" +
  "6300012345677777778889998500000001000000000000000000000000000000000000000000003edb95200bossttutuutttsrqppppppqpomjhea765567788888888999985000000210000000000000000000000" +
  "0000000000000000000006cbbdb6402jjpstttutttttttsrqqpqqpqqppnljgdca9999888888999988400001320000000000000000000000000000000000000000004cea9aec7510hjmqsstttttuuttsssrqpooop" +
  "onkigfgffeecaabbbbcbaa9861000243200000001000000000000000"
const FACE_W = 112
const FACE_H = 56

/** The code's own characters, light to heavy ink, so each cell's glyph carries its tone. */
const FACE_RAMP = ["-:;", ':;"~', "()=<>/", "itrcl{}", "osnaefu", "dhkpbyx", "ESWDAH@", "mwWDNH@"]

/** Tracked features on the portrait, as fractions of the face grid. */
const FACE_MARKS: [string, number, number, number, number][] = [
  ["face", 0.17, 0.1, 0.66, 0.84],
  ["eye:l", 0.3, 0.42, 0.11, 0.08],
  ["eye:r", 0.56, 0.42, 0.11, 0.08],
  ["mouth", 0.42, 0.68, 0.17, 0.08],
]

const CMD = "nvim ~/kedhar/desk.tsx"
const COMMENT = "        // i build the things i want to use"
const COMMENT_AT = 22
const FACE_CMD = ":!./face --track"
const SPLIT_CMD = ":vsplit README.md"

/** Boot schedule, in ms from the start. */
const T = {
  cmd: 500, cmdStep: 46, lines: 1750, lineStep: 22, insert: 2650, comment: 2800, commentStep: 52,
  esc: 4950, faceCmd: 5300, faceCmdStep: 48, faceIn: 6250, faceHold: 7150, faceOut: 8750, faceGone: 9450,
  split: 9500, splitStep: 40, splitIn: 10300, splitDone: 10750, fade: 10850, portal: 11150, portalEnd: 12250, os: 12400,
}

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v)
const easeInOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2)
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3)

/** How much of `text` a typist starting at `start` with `step` ms per character has typed by `t`. */
function typed(text: string, t: number, start: number, step: number) {
  return text.slice(0, clamp(Math.floor((t - start) / step), 0, text.length))
}

type Boot = {
  shell: string | null
  lines: number
  mode: "NORMAL" | "INSERT"
  comment: string
  cmdline: string
  face: number
  split: number
  fade: number
  portal: number
  key: string
}

/** Everything the boot shows at time t. `portal` is -1 before the portal opens. */
function bootAt(t: number): Boot {
  const shellCmd = typed(CMD, t, T.cmd, T.cmdStep)
  const inEditor = t >= T.lines - 100
  const lines = inEditor ? clamp(Math.floor((t - T.lines) / T.lineStep) + 1, 0, CODE.length) : 0
  const comment = t >= T.insert ? typed(COMMENT.trimStart(), t, T.comment, T.commentStep) : ""
  const mode = t >= T.insert && t < T.esc ? "INSERT" : "NORMAL"
  let cmdline = ":colorscheme blackmoney"
  if (t >= T.insert && t < T.esc) cmdline = "-- INSERT --"
  if (t >= T.faceCmd && t < T.split) cmdline = typed(FACE_CMD, t, T.faceCmd, T.faceCmdStep)
  if (t >= T.split) cmdline = typed(SPLIT_CMD, t, T.split, T.splitStep)
  const face = t < T.faceIn ? 0 : t < T.faceHold ? (t - T.faceIn) / (T.faceHold - T.faceIn) : t < T.faceOut ? 1 : 1 - clamp((t - T.faceOut) / (T.faceGone - T.faceOut))
  const split = easeInOut(clamp((t - T.splitIn) / (T.splitDone - T.splitIn)))
  const fade = clamp((t - T.fade) / (T.portal - T.fade))
  const portal = t < T.portal ? -1 : clamp((t - T.portal) / (T.portalEnd - T.portal))
  let key = ""
  const pick = (s: string) => (s.length ? s[s.length - 1] : "")
  if (t >= T.cmd && t < T.lines) key = t < T.cmd + CMD.length * T.cmdStep ? pick(shellCmd) : "enter"
  else if (t >= T.comment && t < T.esc) key = comment.length < COMMENT.trimStart().length ? pick(comment) : ""
  else if (t >= T.esc && t < T.esc + 260) key = "esc"
  else if (t >= T.faceCmd && t < T.faceIn) key = cmdline.length < FACE_CMD.length ? pick(cmdline) : "enter"
  else if (t >= T.split && t < T.splitIn) key = cmdline.length < SPLIT_CMD.length ? pick(cmdline) : "enter"
  return { shell: inEditor ? null : shellCmd, lines, mode, comment, cmdline, face, split, fade, portal, key }
}

/** The portal ellipse: rx, ry in px for progress k over a w x h screen. Starts small, ends past the corners. */
function portalSize(k: number, w: number, h: number) {
  const cover = Math.hypot(w, h) * 0.62
  const r0 = Math.min(w, h) * 0.2
  const e = k < 0.55 ? easeOut(k / 0.55) * 0.35 : 0.35 + Math.pow((k - 0.55) / 0.45, 2.2) * 0.65
  const rx = r0 + (cover - r0) * e
  return { rx, ry: rx * 0.86 }
}

type Step = { c: string } | { o: string; n: number; hold?: number }
const CHAR = 34
const ENTER = 220
const LINE = 46
const GAP = 240

/** Start and duration of each step of a section's script. */
function scriptPlan(steps: Step[]) {
  let t = 0
  return steps.map((s) => {
    const start = t
    const dur = "c" in s ? s.c.length * CHAR + ENTER : s.n * LINE + (s.hold || 0)
    t += dur + GAP
    return { start, dur }
  })
}

/** For each step at time t: characters typed (commands) or lines shown (outputs); -1 = not started. */
function scriptAt(steps: Step[], t: number) {
  const plan = scriptPlan(steps)
  return steps.map((s, i) => {
    const p = plan[i]
    if (t < p.start) return -1
    if ("c" in s) return Math.min(s.c.length, Math.floor((t - p.start) / CHAR))
    return Math.min(s.n, Math.floor((t - p.start) / LINE) + 1)
  })
}

function scriptEnd(steps: Step[]) {
  const p = scriptPlan(steps)
  return p.length ? p[p.length - 1].start + p[p.length - 1].dur : 0
}

/** The key being pressed at time t of a script, for the hands. */
function scriptKey(steps: Step[], t: number) {
  const plan = scriptPlan(steps)
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i]
    if (!("c" in s)) continue
    const k = Math.floor((t - plan[i].start) / CHAR)
    if (k >= 0 && k < s.c.length) return s.c[k]
    if (k >= s.c.length && t < plan[i].start + plan[i].dur) return "enter"
  }
  return ""
}

/** One frame of the wheel: free spin with friction until slow, then a spring onto the nearest card. */
function wheelStep(pos: number, vel: number, target: number | null) {
  if (target === null) {
    pos += vel
    vel *= 0.9
    if (Math.abs(vel) < 0.015) target = Math.round(pos + vel * 4)
    return { pos, vel, target, settled: false }
  }
  vel = (vel + (target - pos) * 0.12) * 0.64
  pos += vel
  if (Math.abs(target - pos) < 0.003 && Math.abs(vel) < 0.003) return { pos: target, vel: 0, target, settled: true }
  return { pos, vel, target, settled: false }
}

const DIRS = ["whoami", "themes", "stack", "talks", "work"]
const THEME_IDS = ["blackmoney", "circuit", "lightning", "ember", "lilac", "paper"]
const COMMANDS = ["help", "ls", "cd", "theme", "clear", "mail", "whoami", "date", "echo", "boot", "face", "sudo"]

type Parsed = { kind: string; arg: string; dir: number; theme: number }

/** Parse a line typed into the shell. Folder names work on their own: `stack` is `cd stack/`. */
function parseCmd(line: string): Parsed {
  const parts = line.trim().split(/\s+/)
  const head = (parts[0] || "").toLowerCase()
  const arg = parts.slice(1).join(" ")
  const dirOf = (x: string) => DIRS.indexOf(x.toLowerCase().replace(/^~\/?/, "").replace(/\/$/, ""))
  const out = (kind: string, extra: Partial<Parsed> = {}): Parsed => ({ kind, arg, dir: -1, theme: -1, ...extra })
  if (!head) return out("empty")
  if (head === "cd" || head === "open") return out("cd", { dir: arg ? dirOf(arg) : 0 })
  if (head !== "whoami" && dirOf(head) >= 0) return out("cd", { arg: head, dir: dirOf(head) })
  if (head === "theme" || head === "colorscheme" || head === ":colorscheme") return out("theme", { theme: THEME_IDS.indexOf(arg.toLowerCase()) })
  if (head === "contact" || head === "email") return out("mail")
  if (head === "reboot" || head === "nvim" || head === "vim") return out("boot")
  if (COMMANDS.indexOf(head) >= 0) return out(head)
  return out("unknown", { arg: parts[0] })
}

/** Tab completion: the completed line, or the line unchanged plus the candidates when it is ambiguous. */
function complete(line: string) {
  const parts = line.replace(/^\s+/, "").split(/\s+/)
  const last = (parts[parts.length - 1] || "").toLowerCase()
  const head = parts[0].toLowerCase()
  const pool = parts.length <= 1 ? COMMANDS.concat(DIRS.slice(1).map((d) => d + "/")) : head === "theme" || head === "colorscheme" ? THEME_IDS : DIRS.map((d) => d + "/")
  const hits = pool.filter((c) => c.startsWith(last))
  if (!hits.length) return { line, hits }
  let pre = hits[0]
  for (const h of hits) while (!h.startsWith(pre)) pre = pre.slice(0, -1)
  const done = hits.length === 1 && !pre.endsWith("/") ? pre + " " : pre
  return { line: parts.slice(0, -1).concat(done).join(" "), hits: hits.length > 1 ? hits : [] }
}

/** Calendar cell -> date (weeks start on the Monday before 1 Jan 2026) and a commit count for its level. */
function calDay(week: number, day: number, level: number) {
  const d = new Date(Date.UTC(2025, 11, 29 + week * 7 + day))
  const m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.getUTCMonth()]
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getUTCDay()]
  const n = level === 0 ? 0 : [0, 1, 3, 6, 10][level] + ((week * 7 + day) % 3)
  return wd + " " + m + " " + d.getUTCDate() + " · " + (n === 1 ? "1 commit" : n + " commits")
}

/** Signed shortest offset of item i from the active position on a wheel of n items. */
function wheelOffset(i: number, pos: number, n: number) {
  let d = (i - pos) % n
  if (d > n / 2) d -= n
  if (d < -n / 2) d += n
  return d
}

const wrap = (i: number, n: number) => ((i % n) + n) % n

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Ridge heights: rows x cols, a contribution year folded into a ridgeline. */
function ridges(seed: number, rows: number, cols: number, mask?: number[][]) {
  const r = rng(seed)
  const peaks = [0.28, 0.5, 0.72].map((c) => ({ c: c + (r() - 0.5) * 0.06, w: 0.07 + r() * 0.05, h: 0.6 + r() * 0.4 }))
  const out: number[][] = []
  for (let y = 0; y < rows; y++) {
    const row: number[] = []
    const fy = y / (rows - 1)
    for (let x = 0; x < cols; x++) {
      const fx = x / (cols - 1)
      let v = 0
      for (const p of peaks) {
        const dx = (fx - p.c - Math.sin(fy * 3 + p.c * 9) * 0.05) / p.w
        v += p.h * Math.exp(-dx * dx) * (0.45 + 0.55 * Math.sin(fy * Math.PI))
      }
      v += r() * 0.12
      if (mask) v = v * 0.3 + (mask[y] ? mask[y][x] || 0 : 0) * 0.95
      row.push(clamp(v, 0, 1.2))
    }
    out.push(row)
  }
  return out
}

type Seg = { x1: number; y1: number; x2: number; y2: number; t0: number; t1: number; tip: boolean; fork: boolean }

/** A root system grown from one seed: segments with normalised grow windows [t0, t1]. */
function tree(seed: number, x: number, y: number) {
  const r = rng(seed)
  const segs: Seg[] = []
  const grow = (x1: number, y1: number, a: number, len: number, depth: number, t: number) => {
    if (segs.length > 260) return
    const x2 = x1 + Math.cos(a) * len
    const y2 = y1 + Math.sin(a) * len
    const dur = len / 60
    const seg: Seg = { x1, y1, x2, y2, t0: t, t1: t + dur, tip: false, fork: false }
    segs.push(seg)
    if (depth <= 0 || len < 4) { seg.tip = true; return }
    const n = r() < 0.32 + depth * 0.04 ? 2 : 1
    seg.fork = n === 2
    for (let k = 0; k < n; k++) {
      const turn = n === 1 ? (r() - 0.5) * 0.5 : (k === 0 ? -1 : 1) * (0.25 + r() * 0.5)
      grow(x2, y2, a + turn - (a + Math.PI / 2) * 0.12, len * (0.82 + r() * 0.13), depth - 1, t + dur)
    }
  }
  grow(x, y, -Math.PI / 2 + 0.25, 24, 11, 0)
  const end = Math.max(...segs.map((s) => s.t1))
  for (const s of segs) { s.t0 /= end; s.t1 /= end }
  const length = segs.reduce((a, s) => a + Math.hypot(s.x2 - s.x1, s.y2 - s.y1), 0)
  return { segs, tips: segs.filter((s) => s.tip).length, forks: segs.filter((s) => s.fork).length, length }
}

/** Contribution calendar: 7 x weeks levels 0-4. */
function calendar(seed: number, weeks: number) {
  const r = rng(seed)
  const out: number[] = []
  for (let w = 0; w < weeks; w++) {
    const busy = 0.35 + 0.45 * Math.sin(w / 6) ** 2
    for (let d = 0; d < 7; d++) {
      const weekend = d >= 5 ? 0.45 : 1
      const v = r() * busy * weekend
      out.push(v < 0.12 ? 0 : v < 0.25 ? 1 : v < 0.4 ? 2 : v < 0.55 ? 3 : 4)
    }
  }
  return out
}

type Tok = [string, string]
/** A tiny TSX highlighter: keyword, string, tag, comment, punctuation or plain. */
function tokenize(line: string): Tok[] {
  const out: Tok[] = []
  const re = /(\/\/.*$)|("[^"]*")|(<\/?[A-Za-z]+|\/?>)|\b(import|from|export|function|const|return|type)\b|([{}()[\]=,:;])|([^"/<{}()[\]=,:;]+?(?=\b(?:import|from|export|function|const|return|type)\b|["/<{}()[\]=,:;]|$)|.)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(line))) {
    const kind = m[1] ? "c" : m[2] ? "s" : m[3] ? "t" : m[4] ? "k" : m[5] ? "p" : "x"
    const prev = out[out.length - 1]
    if (prev && prev[0] === kind && kind === "x") prev[1] += m[0]
    else out.push([kind, m[0]])
  }
  return out
}
// #endregion

/* ------------------------------------------------------------------ sections */

const SCRIPTS: Record<SectionId, Step[]> = {
  whoami: [
    { o: "chart", n: 1, hold: 600 },
    { c: "whoami" }, { o: "bio", n: 4 },
    { c: "fetch kedhareswer" }, { o: "fetch", n: 4 },
    { c: "ls links/" }, { o: "links", n: 1 },
  ],
  themes: [
    { c: "fetch themes/" }, { o: "palettes", n: 1 },
    { c: "git log --graph themes/" }, { o: "cards", n: 2, hold: 200 },
  ],
  stack: [
    { c: "stack --languages" }, { o: "langs", n: 8 },
    { c: "stack --tools" }, { o: "tools", n: 4 },
    { c: "node calendar.mjs 2026" }, { o: "calendar", n: 8 },
  ],
  talks: [
    { c: "fetch talks/" }, { o: "talkstats", n: 2 },
    { c: "git log --format='%ad %s' talks" }, { o: "talklog", n: 6 },
    { c: "ls photos/" }, { o: "photos", n: 3 },
  ],
  work: [
    { c: "fetch work/" }, { o: "workstats", n: 2 },
    { c: "git log --format='%ad %s' work" }, { o: "worklog", n: 9 },
    { c: "mail --to kedhar" }, { o: "mail", n: 1 },
  ],
}

const STATUS: Record<SectionId, { cells: [string, string][]; cmd: string }> = {
  whoami: { cells: [["components", "140"], ["templates", "60"], ["clients", "3"]], cmd: ":e ~/whoami" },
  themes: { cells: [["themes", "6"], ["built-in", "6"]], cmd: ":colorscheme" },
  stack: { cells: [["langs", "8"], ["tools", "12"]], cmd: ":e ~/stack" },
  talks: { cells: [["talks", "3"], ["cities", "3"], ["since", "2025"]], cmd: ":e ~/talks" },
  work: { cells: [["roles", "3"], ["since", "2023"], ["now", "C1"]], cmd: ":e ~/work" },
}

const RIDGE_ROWS = 22
const RIDGE_COLS = 56
const RIDGE = ridges(661, RIDGE_ROWS, RIDGE_COLS)
const TREE = tree(783, 58, 214)
const CAL = calendar(2026, 47)

/* --------------------------------------------------------------------- view */

function Code({ line }: { line: string }) {
  return (
    <>
      {tokenize(line).map((tk, i) => (
        <span key={i} className={"wt-tk-" + tk[0]}>{tk[1]}</span>
      ))}
    </>
  )
}

function Chart({ t, handle, ridge }: { t: number; handle: string; ridge: number[][] }) {
  const [hover, setHover] = React.useState(null as null | { row: number; col: number })
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    const k = Math.min(r.width / 520, r.height / 230)
    const vx = (e.clientX - r.left - (r.width - 520 * k) / 2) / k
    const vy = (e.clientY - r.top - (r.height - 230 * k) / 2) / k
    const row = Math.round(clamp((vy - 52) / 6.4, 0, ridge.length - 1))
    const col = Math.round(clamp(((vx - 40) / 430) * (ridge[0].length - 1), 0, ridge[0].length - 1))
    setHover({ row, col })
  }
  const secRow = hover ? hover.row : 11
  const draw = clamp(t / 1100)
  const g = clamp((t - 1300) / 2300)
  const ridgeFade = 1 - 0.75 * clamp((t - 1300) / 1600)
  const reached = Math.round(661 * easeOut(g))
  const grownSegs = TREE.segs.filter((s) => s.t1 <= g)
  const tips = grownSegs.filter((s) => s.tip).length
  const forks = grownSegs.filter((s) => s.fork).length
  const len = Math.round(grownSegs.reduce((a, s) => a + Math.hypot(s.x2 - s.x1, s.y2 - s.y1), 0))
  const rows = ridge.length
  const cols = ridge[0].length
  return (
    <div className="wt-chart">
      <div className="wt-chart-plot">
        <div className="wt-chart-cap"><b>{"KD"}</b> 661 points · 1 per contribution · 2026</div>
        <svg viewBox="0 0 520 230" preserveAspectRatio="xMidYMid meet" className="wt-chart-svg" aria-hidden="true" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
          <g opacity={ridgeFade}>
            {ridge.map((row, y) => {
              const base = 58 + y * 6.4
              const k = clamp(draw * (cols + rows) - y, 0, cols) / cols
              const n = Math.max(2, Math.round(k * cols))
              let d = ""
              for (let x = 0; x < n; x++) d += (x ? "L" : "M") + (40 + (x * 430) / (cols - 1)).toFixed(1) + " " + (base - row[x] * 38).toFixed(1)
              const close = d + "L" + (40 + ((n - 1) * 430) / (cols - 1)).toFixed(1) + " " + (base + 3) + "L40 " + (base + 3) + "Z"
              return (
                <g key={y}>
                  <path d={close} className="wt-ridge-fill" />
                  <path d={d} className="wt-ridge" />
                </g>
              )
            })}
          </g>
          {hover ? (() => {
            const row = ridge[secRow]
            let d = ""
            for (let x = 0; x < cols; x++) d += (x ? "L" : "M") + (40 + (x * 430) / (cols - 1)).toFixed(1) + " " + (58 + secRow * 6.4 - row[x] * 38).toFixed(1)
            return <path d={d} className="wt-ridge wt-ridge-hot" />
          })() : null}
          <line x1="40" y1="20" x2="470" y2="20" className="wt-dim-line" />
          <line x1="40" y1="16" x2="40" y2="24" className="wt-dim-line" />
          <line x1="470" y1="16" x2="470" y2="24" className="wt-dim-line" />
          <text x="255" y="13" className="wt-svgt" textAnchor="middle">55.4 mm</text>
          <g transform={"translate(0 " + (58 + secRow * 6.4 + 2 - 132) + ")"} className="wt-sec">
            <line x1="30" y1="132" x2="480" y2="132" className="wt-dash" />
            <text x="26" y="126" className="wt-svgt">A</text>
            <text x="476" y="126" className="wt-svgt">A</text>
          </g>
          {hover ? (
            <g className="wt-echo">
              <line x1={40 + (hover.col * 430) / (cols - 1)} y1="26" x2={40 + (hover.col * 430) / (cols - 1)} y2="206" className="wt-cross" />
              <circle cx={40 + (hover.col * 430) / (cols - 1)} cy={58 + hover.row * 6.4 - ridge[hover.row][hover.col] * 38} r="2.6" className="wt-echo-dot" />
              <text x={Math.min(400, 46 + (hover.col * 430) / (cols - 1))} y={Math.max(36, 50 + hover.row * 6.4 - ridge[hover.row][hover.col] * 38)} className="wt-svgt wt-svgt-b">
                {"r" + hover.row + " c" + hover.col + " · " + (ridge[hover.row][hover.col] * 4.3).toFixed(2) + " mm"}
              </text>
            </g>
          ) : null}
          <g>
            {TREE.segs.map((s, i) => {
              const f = clamp((g - s.t0) / Math.max(0.0001, s.t1 - s.t0))
              if (f <= 0) return null
              return <line key={i} x1={s.x1} y1={s.y1} x2={s.x1 + (s.x2 - s.x1) * f} y2={s.y1 + (s.y2 - s.y1) * f} className="wt-root-line" />
            })}
          </g>
          <text x="66" y="203" className="wt-svgt wt-svgt-b" opacity={g > 0.05 ? 1 : 0}>root carries {Math.round(783 * easeOut(g))}</text>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <text key={n} x={40 + (n - 1) * 61.4} y="228" className="wt-svgt">{n}</text>
          ))}
        </svg>
      </div>
      <div className="wt-chart-side">
        <div className="wt-side-h"><span>section A-A</span><span className={hover ? "wt-live-tag" : ""}>{hover ? "echo at pointer" : "echo at rest"}</span></div>
        <svg viewBox="0 0 160 44" className="wt-area" aria-hidden="true">
          <path d={"M0 44" + ridge[secRow].map((v, i) => "L" + ((i * 160) / (cols - 1)).toFixed(1) + " " + (44 - Math.min(1, v) * 40 * draw).toFixed(1)).join("") + "L160 44Z"} className="wt-area-fill" />
          {hover ? <line x1={(hover.col * 160) / (cols - 1)} y1="0" x2={(hover.col * 160) / (cols - 1)} y2="44" className="wt-cross" /> : null}
        </svg>
        <div className="wt-side-row wt-side-hd"><span>numeric twin</span><span>as counts</span></div>
        <div className="wt-side-row"><span>members</span><b>{grownSegs.length}</b></div>
        <div className="wt-side-row"><span>tips</span><b>{tips}</b></div>
        <div className="wt-side-row"><span>junctions</span><b>{forks}</b></div>
        <div className="wt-side-row"><span>length</span><b>{len} mm</b></div>
        <div className="wt-side-row"><span>grown</span><b>{(g * 4.3).toFixed(1)} s</b></div>
        <div className="wt-side-row"><span>reached</span><b>{reached} / 661</b></div>
        <div className="wt-side-tag"><span>{handle}</span><span>scale 1:1</span></div>
      </div>
    </div>
  )
}

function Calendar({ t }: { t: number }) {
  const [hot, setHot] = React.useState(-1)
  const weeks = 47
  const shown = Math.floor(clamp(t / 1400) * weeks)
  return (
    <div className="wt-out">
      <div className="wt-dim">{'renderYear("2026", { from: "jan", to: "nov" }) // public commits'}</div>
      <div className="wt-cal">
        <div className="wt-cal-m">{["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov"].map((m) => <span key={m}>{m}</span>)}</div>
        <div className="wt-cal-d">{["Mon", "", "Wed", "", "Fri", "", "Sun"].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div
          className="wt-cal-g"
          onPointerMove={(e) => { const i = Number((e.target as HTMLElement).getAttribute("data-i")); if (!Number.isNaN(i) && (e.target as HTMLElement).hasAttribute("data-i")) setHot(i) }}
          onPointerLeave={() => setHot(-1)}
        >
          {CAL.map((v, i) => {
            const w = Math.floor(i / 7)
            return <i key={i} data-i={i} className={"wt-c" + (w < shown ? v : 0) + (i === hot ? " wt-c-hot" : "")} style={{ gridColumn: w + 1, gridRow: (i % 7) + 1 }} />
          })}
        </div>
      </div>
      <div className="wt-cal-key wt-dim">
        <span className="wt-cal-scale">none <i className="wt-c1" /><i className="wt-c2" /><i className="wt-c3" /><i className="wt-c4" /> more</span>
        <span className={"wt-cal-read" + (hot >= 0 ? " wt-on" : "")}>{hot >= 0 ? calDay(Math.floor(hot / 7), hot % 7, CAL[hot]) : "hover a day"}</span>
      </div>
    </div>
  )
}

function Out({
  id, n, t, theme, setTheme, setPreview, base, email, githubHref, ridge,
}: {
  id: string; n: number; t: number; theme: number; setTheme: (i: number) => void; setPreview: (i: number) => void; base: string; email: string; githubHref: string; ridge: number[][]
}) {
  switch (id) {
    case "chart":
      return <Chart t={t} handle="kedhareswer" ridge={ridge} />
    case "bio":
      return <div className="wt-out">{BIO.slice(0, n).map((l, i) => <div key={i}>{l}</div>)}</div>
    case "fetch": {
      const rows: [string, string, string][] = [
        ["components", "140", "own 140 · registry 21st"],
        ["templates", "60", "one page each"],
        ["clients", "3", "Client 1 · Client 2 · Client 3"],
        ["contribs", "661", "2026-01-01 → today"],
      ]
      return (
        <div className="wt-out wt-kv">
          {rows.slice(0, n).map((r) => (
            <div key={r[0]} className="wt-kv-row"><span>{r[0]}</span><b className="wt-n">{r[1]}</b><span className="wt-dim">{r[2]}</span></div>
          ))}
        </div>
      )
    }
    case "links":
      return (
        <div className="wt-out wt-links">
          <a href={githubHref}>github</a><a href={githubHref}>21st</a><a href={githubHref}>twitter</a><a href={"mailto:" + email}>mail</a>
        </div>
      )
    case "palettes":
      return <div className="wt-out wt-dim">palettes 6 · click one to recolor the editor</div>
    case "cards":
      return (
        <div className="wt-out">
          <div className="wt-themes">
            {THEMES.slice(0, n * 3).map((th, i) => (
              <button
                key={th.id}
                type="button"
                className={"wt-theme" + (i === theme ? " wt-on" : "")}
                onClick={() => setTheme(i)}
                onPointerEnter={() => setPreview(i)}
                onPointerLeave={() => setPreview(-1)}
                onFocus={() => setPreview(i)}
                onBlur={() => setPreview(-1)}
                aria-pressed={i === theme}
                style={{ background: th.v[0], color: th.v[1], borderColor: i === theme ? th.v[7] : th.v[3] }}
              >
                <span className="wt-theme-bars">
                  {[0.8, 0.55, 0.7, 0.4].map((w, k) => (
                    <i key={k} style={{ width: w * 100 + "%", background: th.v[4 + (k % 3)] }} />
                  ))}
                </span>
                <span className="wt-theme-sw" style={{ background: th.v[6] }} />
                <span className="wt-theme-name">{th.label}</span>
                {i === theme ? <span className="wt-theme-ok" style={{ color: th.v[7] }}>✓</span> : <span className="wt-theme-try" style={{ color: th.v[2] }}>click to apply</span>}
              </button>
            ))}
          </div>
        </div>
      )
    case "langs":
      return (
        <div className="wt-out wt-bars">
          {LANGS.slice(0, n).map(([l, v]) => (
            <div key={l} className="wt-bar-row">
              <span>{l}</span>
              <i className="wt-bar"><i style={{ width: (v / 42) * 100 + "%" }} /></i>
              <b className="wt-n">{v} repos</b>
            </div>
          ))}
        </div>
      )
    case "tools":
      return (
        <div className="wt-out wt-tools">
          {TOOLS.slice(0, n * 3).map(([l, v]) => (
            <div key={l} className="wt-tool"><svg className="wt-ico" viewBox="0 0 12 12" aria-hidden="true"><path d={ICONS[TOOLS.findIndex((x) => x[0] === l) % ICONS.length]} /></svg><span>{l}</span><b className="wt-n">{v}</b></div>
          ))}
          <div className="wt-tools-note wt-dim">numbers: repos with evidence (files, topics, names)</div>
        </div>
      )
    case "calendar":
      return <Calendar t={t} />
    case "talkstats":
      return (
        <div className="wt-out wt-kv">
          {[["talks", "3", ""], ["places", "3", "Hyderabad · Bengaluru · Remote"]].slice(0, n).map((r) => (
            <div key={r[0]} className="wt-kv-row"><span>{r[0]}</span><b className="wt-n">{r[1]}</b><span>{r[2]}</span></div>
          ))}
        </div>
      )
    case "talklog":
      return (
        <div className="wt-out wt-log">
          {TALKS.slice(0, Math.ceil(n / 2)).map((tk) => (
            <div key={tk.date} className="wt-log-row">
              <span className="wt-dim">{tk.date}</span>
              <span><a href={"mailto:" + email} className="wt-u">{tk.title}</a> · {tk.where}<br /><span className="wt-dim">{tk.note}</span></span>
            </div>
          ))}
        </div>
      )
    case "photos":
      return (
        <div className="wt-out wt-photos">
          {TALKS.slice(0, n).map((tk) => (
            <figure key={tk.image} className="wt-photo">
              <img src={base + tk.image} alt={tk.title + ", " + tk.where} width={640} height={482} loading="lazy" />
              <figcaption>{tk.title}<span className="wt-dim">{tk.date}</span></figcaption>
            </figure>
          ))}
        </div>
      )
    case "workstats":
      return (
        <div className="wt-out wt-kv">
          {[["entries", "3"], ["programs", "2"]].slice(0, n).map((r) => (
            <div key={r[0]} className="wt-kv-row"><span>{r[0]}</span><b className="wt-n">{r[1]}</b><span /></div>
          ))}
        </div>
      )
    case "worklog":
      return (
        <div className="wt-out wt-log">
          {WORK.slice(0, Math.ceil(n / 3)).map((w) => (
            <div key={w.from} className="wt-log-row">
              <span className="wt-dim">{w.from} - {w.to}</span>
              <span>{w.role} <span className="wt-u">@ {w.org}</span> <span className="wt-dim">· {w.where}</span><br /><span className="wt-dim">{w.note}</span></span>
            </div>
          ))}
        </div>
      )
    case "mail":
      return (
        <div className="wt-out wt-links"><a href={"mailto:" + email}>{email}</a></div>
      )
  }
  return null
}

// 12 x 12 pictograms for the tools: atom, wind, leaf, cube, bolt, triangle, pen, donut, hexagon, brush, cloud, branch
const ICONS = [
  "M6 4.6a1.4 1.4 0 1 1 0 2.8a1.4 1.4 0 1 1 0-2.8ZM1 6c0-1.2 2.2-2.2 5-2.2s5 1 5 2.2s-2.2 2.2-5 2.2S1 7.2 1 6Zm1.2 0c0 .7 1.7 1.3 3.8 1.3S9.8 6.7 9.8 6S8.1 4.7 6 4.7S2.2 5.3 2.2 6Z",
  "M1 4h7a2 2 0 1 0-2-2h1.2a.8.8 0 1 1 .8.8H1Zm0 2.6h9a1.6 1.6 0 1 1-1.6 1.6h1.2a.4.4 0 1 0 .4-.4H1Zm0 2.6h5v1.2H1Z",
  "M10.5 1.5C4 1.5 1.5 4.5 1.5 10.5c3-1 6-1 7.5-3.5c1.2-2 1.5-3.5 1.5-5.5ZM3 9l4-4",
  "M6 1l4.5 2.5v5L6 11L1.5 8.5v-5Zm0 1.4L2.9 4.1L6 5.8l3.1-1.7ZM2.8 5.2v2.6L5.4 9.3V6.7Zm6.4 0L6.6 6.7v2.6l2.6-1.5Z",
  "M7 1L2 7h3.5L4.5 11L10 5H6.5Z",
  "M6 1.5L11 10.5H1Z",
  "M9 1l2 2l-6.5 6.5L1.5 10.5l1-3Z",
  "M6 1a5 5 0 1 1 0 10A5 5 0 1 1 6 1Zm0 3a2 2 0 1 0 0 4a2 2 0 1 0 0-4Z",
  "M6 1l4.4 2.5v5L6 11L1.6 8.5v-5Z",
  "M10.5 1L5 6.5l1 1L11 2ZM4.2 7.3C2.5 7.3 2 8.8 1.5 10.5c1.6-.3 3.6-.4 3.6-2.3Z",
  "M3.5 9.5a2.5 2.5 0 0 1 0-5a3 3 0 0 1 5.8.8a2.1 2.1 0 0 1-.3 4.2Z",
  "M3 1.5a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4ZM9 3a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4ZM3 8.1a1.2 1.2 0 1 1 0 2.4a1.2 1.2 0 1 1 0-2.4ZM2.5 3.6h1v4.6h-1ZM8.5 5.2h1c0 2-2 2.4-5.5 3.3v-1c3-.8 4.5-1 4.5-2.3Z",
]

function CardArt({ id, mono }: { id: SectionId; mono: string }) {
  if (id === "whoami") return <span className="wt-card-mono">{mono}</span>
  if (id === "themes")
    return (
      <span className="wt-card-th">
        <i className="wt-card-dash" />
        <span>{THEMES.map((th) => <i key={th.id} style={{ background: th.v[4] }} />)}</span>
      </span>
    )
  if (id === "stack")
    return <span className="wt-card-grid">{ICONS.slice(0, 12).map((d, i) => <svg key={i} viewBox="0 0 12 12" aria-hidden="true"><path d={d} /></svg>)}</span>
  if (id === "talks")
    return (
      <svg viewBox="0 0 40 40" className="wt-card-globe" aria-hidden="true">
        <circle cx="20" cy="20" r="15" /><ellipse cx="20" cy="20" rx="6" ry="15" /><path d="M5 20h30M8 12h24M8 28h24" />
      </svg>
    )
  return <span className="wt-card-lines">{[0.9, 0.7, 0.85, 0.5, 0.75].map((w, i) => <i key={i} style={{ width: w * 100 + "%" }} />)}</span>
}

/* ------------------------------------------------------------------ helpers */

function splats() {
  const r = rng(7)
  return [0.2, 0.52, 0.84].map((cy, b) => {
    const big = b === 1 ? 1.2 : 1
    const lines: [number, number, number, number, number][] = []
    const dots: [number, number, number][] = []
    // a dense core of short, thick strokes
    for (let i = 0; i < 70; i++) {
      const a = Math.PI + (r() - 0.5) * 2.6
      const l = (3 + r() * 12) * big
      const oy = (r() - 0.5) * 26
      lines.push([0, oy, Math.cos(a) * l, oy + Math.sin(a) * l, 1.2 + r() * 1.8])
    }
    // hairs: the longer, the finer, splayed mostly away from the wheel
    for (let i = 0; i < 170; i++) {
      const a = Math.PI + (r() - 0.5) * (r() < 0.75 ? 1.5 : 2.7)
      const l = (10 + Math.pow(r(), 1.6) * 70) * big
      const oy = (r() - 0.5) * 34
      const x0 = Math.cos(a) * 4
      lines.push([x0, oy, Math.cos(a) * l, oy + Math.sin(a) * l * 1.15, Math.max(0.25, 1.6 - l / 45)])
    }
    // droplets flung past the hairs
    for (let i = 0; i < 34; i++) {
      const a = Math.PI + (r() - 0.5) * 2
      const d = (30 + r() * 52) * big
      dots.push([Math.cos(a) * d, (r() - 0.5) * 20 + Math.sin(a) * d * 1.1, 0.5 + r() * r() * 2.2])
    }
    return { cy, lines, dots }
  })
}
const SPLATS = splats()

const KEYROWS = ["esc 1 2 3 4 5 6 7 8 9 0 - =", "q w e r t y u i o p [ ]", "a s d f g h j k l ; ' enter", "z x c v b n m , . /"]
const keyXY = (row: number, col: number) => ({ x: 84 + row * 9 + col * 27, y: 12 + row * 13 })
/** Finger for a key: 0-4 left hand (pinky..thumb), 5-9 right hand (thumb..pinky). */
const fingerOf = (row: number, col: number) => {
  const x = col - (row === 0 ? 1 : 0)
  return x <= 0 ? 0 : x === 1 ? 1 : x === 2 ? 2 : x <= 4 ? 3 : x <= 6 ? 6 : x === 7 ? 7 : x === 8 ? 8 : 9
}
// right hand seen from above, wrist at 0,0: thumb, index, middle, ring, pinky as mcp, pip, dip, tip
const HAND: [number, number][][] = [
  [[-13, -12], [-21, -21], [-27, -29], [-31, -36]],
  [[-9, -27], [-10, -39], [-10, -47], [-10, -54]],
  [[0, -29], [0, -42], [0, -51], [0, -58]],
  [[8, -27], [9, -38], [9, -46], [9, -52]],
  [[15, -22], [17, -31], [18, -37], [19, -43]],
]
const HAND_X = [196, 324]
const HAND_Y = 118
const handPt = (h: number, p: [number, number]) => [HAND_X[h] + p[0] * (h ? 1 : -1), HAND_Y + p[1]] as [number, number]

function useReducedMotion() {
  const [rm, setRm] = React.useState(false)
  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setRm(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return rm
}

/* ---------------------------------------------------------------- component */

export default function WheelTerminalTemplate({
  height = "100svh",
  name = "Kedhareswer",
  handle = "kedhareswer",
  domain = "kedhareswer.dev",
  monogram = "KD",
  email = "kedhareswer.12110626@gmail.com",
  githubHref = "#",
  playIntro = true,
  autoTour = true,
  assetBase = BASE,
  className,
  style,
}: WheelTerminalTemplateProps) {
  const reduced = useReducedMotion()
  const rootRef = React.useRef(null as null | HTMLDivElement)
  const editorRef = React.useRef(null as null | HTMLDivElement)
  const faceRef = React.useRef(null as null | HTMLCanvasElement)
  const portalRef = React.useRef(null as null | HTMLCanvasElement)
  const eyeRef = React.useRef(null as null | HTMLCanvasElement)
  const eyeReadRef = React.useRef(null as null | HTMLPreElement)
  const leaderRef = React.useRef(null as null | SVGSVGElement)
  const handsRef = React.useRef(null as null | SVGSVGElement)
  const paneRef = React.useRef(null as null | HTMLDivElement)
  const railRef = React.useRef(null as null | HTMLDivElement)
  const eyeStateRef = React.useRef(null as null | HTMLSpanElement)
  const ghostStateRef = React.useRef(null as null | HTMLSpanElement)

  // clock: ms since boot start. Starts at T.os (the desktop) when the boot is skipped.
  const [now, setNow] = React.useState(playIntro ? 0 : T.os + 4000)
  const t0 = React.useRef(0)
  const [sec, setSec] = React.useState(0)
  const [secAt, setSecAt] = React.useState(T.os + 600)
  const [leaving, setLeaving] = React.useState(-1)
  const [theme, setThemeState] = React.useState(0)
  const [preview, setPreview] = React.useState(-1)
  const [lines, setLines] = React.useState([] as { cmd: string; out: React.ReactNode }[])
  const [cleared, setCleared] = React.useState(false)
  const [input, setInput] = React.useState("")
  const [focused, setFocused] = React.useState(false)
  const [replay, setReplay] = React.useState(false)
  const hist = React.useRef([] as string[])
  const histAt = React.useRef(-1)
  const inputRef = React.useRef(null as null | HTMLInputElement)
  const keepFocus = React.useRef(false)
  // the shell keeps the keyboard across folder switches: refocus when its prompt comes back
  const setInputEl = React.useCallback((el: HTMLInputElement | null) => {
    inputRef.current = el
    if (el && keepFocus.current) el.focus({ preventScroll: true })
  }, [])
  const wheelRef = React.useRef(null as null | HTMLDivElement)
  const wheel = React.useRef({ pos: 0, vel: 0, target: null as null | number, drag: null as null | { x: number; y: number; p: number; v: number; lt: number; moved: number; id: number } })
  const [today, setToday] = React.useState("2026-11-26")
  const [ridge, setRidge] = React.useState(RIDGE)
  React.useEffect(() => {
    // rasterise the monogram once and let the contribution ridges spell it
    const c = document.createElement("canvas")
    c.width = RIDGE_COLS
    c.height = RIDGE_ROWS
    const x = c.getContext("2d")
    if (!x) return
    x.fillStyle = "#fff"
    x.font = "900 " + Math.round(RIDGE_ROWS * 1.05) + "px Arial Black, Arial, sans-serif"
    x.textAlign = "center"
    x.textBaseline = "middle"
    x.fillText(monogram.slice(0, 2), RIDGE_COLS / 2, RIDGE_ROWS * 0.56, RIDGE_COLS * 0.86)
    const d = x.getImageData(0, 0, RIDGE_COLS, RIDGE_ROWS).data
    const mask: number[][] = []
    for (let y = 0; y < RIDGE_ROWS; y++) {
      const row: number[] = []
      for (let i = 0; i < RIDGE_COLS; i++) {
        // a 3 x 3 blur so the letters rise out of the ridges instead of stepping
        let sum = 0
        let n = 0
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const yy = y + dy
          const xx = i + dx
          if (yy < 0 || xx < 0 || yy >= RIDGE_ROWS || xx >= RIDGE_COLS) continue
          sum += d[(yy * RIDGE_COLS + xx) * 4] / 255
          n++
        }
        row.push(0.8 * (d[(y * RIDGE_COLS + i) * 4] / 255) + 0.2 * (sum / n))
      }
      mask.push(row)
    }
    setRidge(ridges(661, RIDGE_ROWS, RIDGE_COLS, mask))
  }, [monogram])
  const live = React.useRef({ rebase: -1, hot: false, tour: autoTour, now: 0, sec: 0, secAt: 0, key: "", keyAt: 0, user: 0, pointer: { x: -1, y: -1, at: -1e9 }, touched: false })

  const skip = reduced || (!playIntro && !replay)
  const t = skip ? Math.max(now, T.os + 4000) : now
  const boot = bootAt(Math.min(t, T.os))
  const inBoot = t < T.os
  const os = t - T.os
  const secT = reduced ? 1e9 : t - secAt
  const steps = SCRIPTS[SECTIONS[sec].id]
  const end = scriptEnd(steps)

  live.current.now = t
  live.current.tour = autoTour && !reduced
  live.current.sec = sec
  live.current.secAt = secAt

  React.useEffect(() => {
    const d = new Date()
    setToday(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"))
  }, [])

  // main clock: runs while the boot or a section script is animating
  const busy = !reduced && (inBoot || secT < end + 4200 || leaving >= 0)
  React.useEffect(() => {
    if (!busy) return
    let raf = 0
    let start = performance.now() - live.current.now
    t0.current = start
    const tick = () => {
      // a skip or a replay moves the clock: rebase instead of fighting it
      if (live.current.rebase >= 0) { start = performance.now() - live.current.rebase; live.current.rebase = -1 }
      const n = performance.now() - start
      setNow(n)
      const L = live.current
      const k = n < T.os ? bootAt(n).key : scriptKey(SCRIPTS[SECTIONS[L.sec].id], n - L.secAt)
      if (k && k !== L.key) { L.key = k; L.keyAt = performance.now() }
      if (!k) L.key = ""
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [busy])

  // commit: swap the shell to a folder once the wheel has settled on it
  const commit = React.useCallback((n: number) => {
    const L = live.current
    if (n === L.sec) return
    setLeaving(L.sec)
    setSec(n)
    setSecAt(L.now + 260)
    setLines([])
    setCleared(false)
    window.setTimeout(() => setLeaving(-1), 240)
  }, [])
  // go: turn the wheel to a folder (the shortest way round); the folder opens when it lands
  const go = React.useCallback((next: number, user: boolean) => {
    const L = live.current
    if (L.now < T.os + 500) return
    const W = wheel.current
    const n = SECTIONS.length
    const base = W.target !== null ? W.target : Math.round(W.pos)
    W.target = base + wheelOffset(wrap(next, n), wrap(base, n), n)
    if (user) L.touched = true
    if (reducedRef.current) { W.pos = W.target; W.vel = 0 }
  }, [])
  const reducedRef = React.useRef(false)
  reducedRef.current = reduced

  const setTheme = (i: number) => { live.current.touched = true; setThemeState(i); setPreview(-1) }

  // skip the boot on any key or click
  React.useEffect(() => {
    if (!inBoot || skip) return
    const jump = () => {
      live.current.now = T.os
      live.current.rebase = T.os
      setNow(T.os)
      setSecAt(T.os + 600)
      setReplay(false)
    }
    const el = rootRef.current
    window.addEventListener("keydown", jump)
    el?.addEventListener("pointerdown", jump)
    return () => { window.removeEventListener("keydown", jump); el?.removeEventListener("pointerdown", jump) }
  }, [inBoot, skip])

  // wheel / keys / drag steer the wheel
  React.useEffect(() => {
    const el = rootRef.current
    if (!el || inBoot) return
    let acc = 0
    let lock = 0
    const onWheel = (e: WheelEvent) => {
      const pane = paneRef.current
      if (pane && pane.contains(e.target as Node)) {
        const canDown = pane.scrollTop + pane.clientHeight < pane.scrollHeight - 2
        const canUp = pane.scrollTop > 2
        if ((e.deltaY > 0 && canDown) || (e.deltaY < 0 && canUp)) return
      }
      e.preventDefault()
      live.current.touched = true
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1
      const dy = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit
      if (reducedRef.current) {
        const ts = performance.now()
        acc += dy
        if (ts > lock && Math.abs(acc) > 60) { go(live.current.sec + (acc > 0 ? 1 : -1), true); acc = 0; lock = ts + 400 }
        return
      }
      // a mouse notch (~100 px) turns about one card; a trackpad glides
      const W = wheel.current
      W.target = null
      W.vel = clamp(W.vel + dy * 0.0011, -0.32, 0.32)
    }
    const onKey = (e: KeyboardEvent) => {
      if (document.activeElement && (document.activeElement as HTMLElement).tagName === "INPUT") return
      if (!el.contains(document.activeElement) && !el.matches(":hover")) return
      if (e.key === "ArrowDown") { e.preventDefault(); go(live.current.sec + 1, true) }
      if (e.key === "ArrowUp") { e.preventDefault(); go(live.current.sec - 1, true) }
    }
    el.addEventListener("wheel", onWheel, { passive: false })
    window.addEventListener("keydown", onKey)
    return () => { el.removeEventListener("wheel", onWheel); window.removeEventListener("keydown", onKey) }
  }, [inBoot, go])

  const drag = React.useRef({ moved: 0 })
  const railHoriz = () => (railRef.current?.clientWidth || 0) > (railRef.current?.clientHeight || 0)
  const onRailDown = (e: React.PointerEvent) => {
    const W = wheel.current
    W.drag = { x: e.clientX, y: e.clientY, p: W.pos, v: 0, lt: performance.now(), moved: 0, id: e.pointerId }
    drag.current.moved = 0
  }
  const onRailMove = (e: React.PointerEvent) => {
    const W = wheel.current
    const d = W.drag
    if (!d || d.id !== e.pointerId) return
    const horiz = railHoriz()
    const px = horiz ? d.x - e.clientX : d.y - e.clientY
    if (!d.moved && Math.abs(px) < 5) return
    if (!d.moved) { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); live.current.touched = true }
    d.moved = 1
    drag.current.moved = 1
    const step = horiz ? 118 : (railRef.current?.clientHeight || 500) * 0.2
    const next = d.p + px / step
    const now = performance.now()
    const dt = Math.max(8, now - d.lt)
    d.v = d.v * 0.5 + ((next - W.pos) / dt) * 16 * 0.5
    d.lt = now
    W.pos = next
    W.vel = 0
    W.target = null
  }
  const onRailUp = (e: React.PointerEvent) => {
    const W = wheel.current
    const d = W.drag
    if (!d || d.id !== e.pointerId) return
    W.drag = null
    if (d.moved) { W.vel = clamp(d.v, -0.3, 0.3); W.target = null }
    // a drag that moved must not also click the card under the finger
    window.setTimeout(() => { drag.current.moved = 0 }, 0)
  }

  // auto tour: a ghost steers the wheel while nobody touches the page
  React.useEffect(() => {
    if (!autoTour || reduced || inBoot) return
    const id = window.setInterval(() => {
      const L = live.current
      if (L.touched || document.activeElement === inputRef.current) return
      if (performance.now() - L.pointer.at < 4000) return
      const s = SCRIPTS[SECTIONS[L.sec].id]
      const since = L.now - L.secAt - scriptEnd(s)
      // in themes/, the ghost tries a palette on and puts the default back before moving on
      if (SECTIONS[L.sec].id === "themes") setThemeState(since > 500 && since < 2900 ? 1 : 0)
      if (since > 3600) go(L.sec + 1, false)
    }, 400)
    return () => window.clearInterval(id)
  }, [autoTour, reduced, inBoot, go])

  // pointer + typing for the eye and the hands
  React.useEffect(() => {
    const el = rootRef.current
    if (!el) return
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = el.getBoundingClientRect()
      live.current.pointer = { x: e.clientX - r.left, y: e.clientY - r.top, at: performance.now() }
      const tg = e.target as Element
      live.current.hot = !!(tg && tg.closest && tg.closest("a,button,input,label,.wt-chart-svg,.wt-cal-g,.wt-photo"))
    }
    const leave = () => { live.current.pointer.at = -1e9 }
    const key = (e: KeyboardEvent) => {
      live.current.key = e.key.length === 1 ? e.key.toLowerCase() : e.key === "Escape" ? "esc" : e.key === "Enter" ? "enter" : e.key === " " ? " " : ""
      live.current.keyAt = performance.now()
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerleave", leave)
    window.addEventListener("keydown", key)
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); window.removeEventListener("keydown", key) }
  }, [])

  // ambient loop: eye, leader, ghost pointer, hands. Paused offscreen; one static frame with reduced motion.
  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    let raf = 0
    let visible = true
    const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame) })
    io.observe(root)
    const r = rng(42)
    const dots = Array.from({ length: 820 }, () => {
      const ring = r() < 0.38
      const rad = ring ? 0.3 + r() * 0.12 : Math.pow(r(), 0.6)
      return { a: r() * Math.PI * 2, rad, ring, ph: r() * 6.28, f: 1 + r() * 2 }
    })
    const gaze = { x: 0, y: 0 }
    const ghost = { x: 0, y: 0 }
    const tips: { x: number; y: number }[] = []
    let blinkAt = 3000
    let dil = 0
    const frame = (ts: number) => {
      raf = 0
      const L = live.current
      const rb = root.getBoundingClientRect()
      const W = rb.width
      const H = rb.height
      // pointer: the real one, or a ghost
      const real = ts - L.pointer.at < 2500
      const gx = W * (0.55 + 0.25 * Math.sin(ts / 2300)) + 40 * Math.sin(ts / 610)
      const gy = H * (0.5 + 0.22 * Math.sin(ts / 1700 + 1)) + 30 * Math.cos(ts / 830)
      let tx = gx
      let ty = gy
      // before the tour turns the wheel, the ghost goes to the next card
      if (L.tour && !L.touched && L.now > T.os) {
        const since = L.now - L.secAt - scriptEnd(SCRIPTS[SECTIONS[L.sec].id])
        const next = root.querySelectorAll(".wt-card")[wrap(L.sec + 1, SECTIONS.length)]
        if (since > 2300 && next) {
          const cr = next.getBoundingClientRect()
          tx = cr.left - rb.left + cr.width * 0.6
          ty = cr.top - rb.top + cr.height * 0.55
        }
      }
      ghost.x += (tx - ghost.x) * 0.06
      ghost.y += (ty - ghost.y) * 0.06
      const px = real ? L.pointer.x : ghost.x
      const py = real ? L.pointer.y : ghost.y
      // eye
      const cv = eyeRef.current
      let pupil = { x: -1, y: -1 }
      if (cv && cv.offsetWidth) {
        const dpr = Math.min(2, window.devicePixelRatio || 1)
        const w = cv.offsetWidth
        const h = cv.offsetHeight
        if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
        const ctx = cv.getContext("2d")
        const cr = cv.getBoundingClientRect()
        const cx = cr.left - rb.left + w / 2
        const cy = cr.top - rb.top + h / 2
        const dx = px - cx
        const dy = py - cy
        const dist = Math.hypot(dx, dy) || 1
        const tx = (dx / dist) * Math.min(1, dist / 400) * 0.42
        const ty = (dy / dist) * Math.min(1, dist / 400) * 0.42
        gaze.x += (tx - gaze.x) * 0.12
        gaze.y += (ty - gaze.y) * 0.12
        if (ts > blinkAt + 160) blinkAt = ts + 3500 + r() * 3000
        const blink = ts > blinkAt ? 1 - Math.sin(((ts - blinkAt) / 160) * Math.PI) * 0.9 : 1
        if (ctx) {
          const cs = getComputedStyle(root)
          const fg = cs.getPropertyValue("--fg").trim() || "#eee"
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
          ctx.clearRect(0, 0, w, h)
          ctx.fillStyle = fg
          const rx = w * 0.46
          const ry = h * 0.42 * blink
          const ox = gaze.x * rx * 0.55
          const oy = gaze.y * ry * 0.55
          for (const d of dots) {
            const near = Math.max(0, 1 - Math.hypot(Math.cos(d.a) * d.rad - gaze.x * 0.55, Math.sin(d.a) * d.rad - gaze.y * 0.55) / 0.18)
            const x = w / 2 + Math.cos(d.a) * d.rad * rx + (d.ring ? ox : ox * (1 - d.rad))
            const y = h / 2 + Math.sin(d.a) * d.rad * ry + (d.ring ? oy : oy * (1 - d.rad))
            const al = (d.ring ? 0.85 : 0.35 * (1 - d.rad * 0.5)) * (0.65 + 0.35 * Math.sin(ts / 300 * d.f + d.ph)) * (1 - near * 0.9)
            ctx.globalAlpha = al
            ctx.fillRect(x, y, d.ring ? 1.4 : 1.1, d.ring ? 1.4 : 1.1)
          }
          ctx.globalAlpha = 1
          ctx.strokeStyle = fg
          ctx.lineWidth = 1
          const bx = w / 2 + ox
          const by = h / 2 + oy
          dil += ((L.hot && real ? 1 : 0) - dil) * 0.15
          const s = Math.min(w, h) * (0.13 + dil * 0.09)
          ctx.strokeRect(bx - s / 2, by - s / 2, s, s)
          if (dil > 0.05) {
            ctx.globalAlpha = dil
            const c = s * 0.32
            for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
              ctx.beginPath()
              ctx.moveTo(bx + sx * (s / 2 + 4), by + sy * (s / 2 + 4 - c))
              ctx.lineTo(bx + sx * (s / 2 + 4), by + sy * (s / 2 + 4))
              ctx.lineTo(bx + sx * (s / 2 + 4 - c), by + sy * (s / 2 + 4))
              ctx.stroke()
            }
            ctx.globalAlpha = 1
          }
          pupil = { x: cr.left - rb.left + bx, y: cr.top - rb.top + by }
        }
        if (eyeReadRef.current) eyeReadRef.current.textContent = '["pupil:r"] ' + (0.5 + gaze.x).toFixed(4) + "\n" + (0.5 + gaze.y).toFixed(7) + "\n" + (dist / 1e4).toFixed(7) + "\n" + (real ? (L.hot ? "Target" : "Mouse") : "None")
      }
      if (eyeStateRef.current) eyeStateRef.current.textContent = real && L.hot ? "locked" : real ? "focused" : ts > blinkAt && ts < blinkAt + 160 ? "blink" : "drifting"
      if (ghostStateRef.current) ghostStateRef.current.textContent = L.key && ts - L.keyAt < 900 ? "typing" : document.activeElement === inputRef.current ? "ready" : "idle"
      // leader
      const lead = leaderRef.current
      if (lead) {
        const line = lead.querySelector("line")
        const box = lead.querySelector("rect")
        const arrow = lead.querySelector("path")
        const eyeOn = cv ? Number((cv.parentElement as HTMLElement).style.opacity || "1") > 0.5 : false
        const show = pupil.x >= 0 && eyeOn && L.now > 1800
        lead.style.opacity = show ? "1" : "0"
        if (line) { line.style.strokeDasharray = L.hot && real ? "none" : ""; line.style.opacity = L.hot && real ? "1" : "0.5" }
        if (line && box && show) {
          line.setAttribute("x1", String(pupil.x)); line.setAttribute("y1", String(pupil.y))
          line.setAttribute("x2", String(px)); line.setAttribute("y2", String(py))
          box.setAttribute("x", String(px - 5)); box.setAttribute("y", String(py - 5))
        }
        if (arrow) arrow.setAttribute("transform", "translate(" + px + " " + py + ")")
        if (arrow) arrow.style.opacity = real ? "0" : "1"
      }
      // hands: the finger that owns the pressed key reaches for it
      const hs = handsRef.current
      if (hs && hs.clientWidth) {
        const pressed = L.key && ts - L.keyAt < 420 ? L.key : ""
        let target: [number, number] | null = null
        let tf = -1
        hs.querySelectorAll("[data-k]").forEach((k) => {
          const on = pressed !== "" && k.getAttribute("data-k") === pressed
          k.classList.toggle("wt-key-on", on)
          if (on) { target = [Number(k.getAttribute("data-x")), Number(k.getAttribute("data-y"))]; tf = Number(k.getAttribute("data-f")) }
        })
        hs.querySelectorAll("[data-g]").forEach((el) => {
          const g = Number(el.getAttribute("data-g"))
          const h = g < 5 ? 0 : 1
          const f = h ? g - 5 : 4 - g
          const pts = HAND[f].map((q) => handPt(h, q))
          const st = tips[g] || (tips[g] = { x: 0, y: 0 })
          const goal = target && tf === g ? [(target as [number, number])[0] - pts[3][0], (target as [number, number])[1] + 5 - pts[3][1]] : [0, 0]
          st.x += (goal[0] - st.x) * 0.3
          st.y += (goal[1] - st.y) * 0.3
          const sway = Math.sin(ts / 520 + g) * 0.7
          const out = pts.map((q, j) => [q[0] + st.x * [0, 0.4, 0.75, 1][j] + sway * j * 0.3, q[1] + st.y * [0, 0.4, 0.75, 1][j]])
          el.setAttribute("points", out.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" "))
          const dots = el.parentElement ? el.parentElement.querySelectorAll("circle[data-j]") : []
          dots.forEach((c, j) => { c.setAttribute("cx", out[j][0].toFixed(1)); c.setAttribute("cy", out[j][1].toFixed(1)) })
        })
      }
      if (visible && !reduced) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => { cancelAnimationFrame(raf); io.disconnect() }
  }, [reduced])

  // the wheel: physics each frame, written straight to the cards (no React render per frame)
  React.useEffect(() => {
    if (inBoot) return
    const W = wheel.current
    W.pos = live.current.sec
    W.vel = 0
    W.target = null
    const n = SECTIONS.length
    let raf = 0
    const frame = () => {
      if (!W.drag) {
        const r = wheelStep(W.pos, W.vel, W.target)
        W.pos = r.pos
        W.vel = r.vel
        W.target = r.target
        if (r.settled) {
          W.target = null
          const idx = wrap(Math.round(W.pos), n)
          if (idx !== live.current.sec) commit(idx)
        }
      }
      const el = wheelRef.current
      if (el) {
        const cards = el.querySelectorAll(".wt-card")
        const compact = (railRef.current?.clientWidth || 0) > (railRef.current?.clientHeight || 0)
        cards.forEach((c, i) => {
          const d = wheelOffset(i, W.pos, n)
          const h = c as HTMLElement
          h.style.setProperty("--d", d.toFixed(4))
          const vis = compact ? (Math.abs(d) > 1.55 ? 0 : 1) : clamp((1.6 - Math.abs(d)) / 0.45)
          h.style.opacity = String(Math.max(0, (Number(h.dataset.a) || 1) * (1 - Math.abs(d) * 0.28)) * vis)
          h.dataset.near = Math.abs(d) < 0.5 ? "1" : "0"
          h.style.pointerEvents = vis < 0.05 ? "none" : ""
          h.style.zIndex = String(10 - Math.round(Math.abs(d) * 2))
        })
        railRef.current?.style.setProperty("--spin", Math.min(1, Math.abs(W.vel) * 7 + (W.drag ? 0.25 : 0)).toFixed(3))
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [inBoot, commit])

  // face: the code's own characters arranged into the portrait
  React.useEffect(() => {
    const cv = faceRef.current
    const ed = editorRef.current
    if (!cv || !ed) return
    const k = boot.face
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = ed.clientWidth
    const h = ed.clientHeight
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
    const ctx = cv.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    if (k <= 0) return
    const cs = getComputedStyle(rootRef.current as Element)
    const cols = [cs.getPropertyValue("--dim").trim(), cs.getPropertyValue("--acc2").trim(), cs.getPropertyValue("--acc").trim(), cs.getPropertyValue("--fg").trim()]
    const chH = Math.min((h * 0.96) / FACE_H, (w * 0.6) / FACE_W / 0.56)
    const chW = chH * 0.56
    const fw = chW * FACE_W
    const fh = chH * FACE_H
    const ox = Math.max(0, w * 0.36 - fw / 2)
    const oy = (h - fh) / 2
    const glyphs = CODE.join("").replace(/\s+/g, "")
    const mono = "px ui-monospace,'SF Mono','JetBrains Mono','Cascadia Mono',Menlo,Consolas,monospace"
    ctx.font = "700 " + (chH * 1.05).toFixed(1) + mono
    ctx.textBaseline = "top"
    const r = rng(9)
    const rising = t < T.faceHold
    for (let y = 0; y < FACE_H; y++) {
      for (let x = 0; x < FACE_W; x++) {
        const i = y * FACE_W + x
        const lv = parseInt(FACE[i], 36) / 35
        const th = r() * 0.5 + Math.hypot(x / FACE_W - 0.5, y / FACE_H - 0.45) * 0.95
        const tone = clamp((lv - 0.16) / 0.62)
        if (tone <= 0.02) continue
        const on = clamp((k * 1.45 - th) / 0.12)
        if (on <= 0) continue
        const scramble = rising && on < 1
        const ramp = FACE_RAMP[Math.min(FACE_RAMP.length - 1, Math.floor(tone * FACE_RAMP.length))]
        const ch = scramble ? glyphs[Math.floor(r() * glyphs.length)] : ramp[((i * 2654435761) >>> 7) % ramp.length]
        ctx.globalAlpha = on * (0.35 + 0.65 * tone)
        ctx.fillStyle = cols[tone > 0.55 ? 3 : 0]
        ctx.fillText(ch, ox + x * chW, oy + y * chH + (rising ? 0 : (1 - on) * chH * 3))
      }
    }
    // the tracker locks on once the face has formed
    const lock = clamp((k - 0.7) / 0.3)
    if (lock > 0) {
      ctx.globalAlpha = lock
      ctx.strokeStyle = cols[3]
      ctx.fillStyle = cols[3]
      ctx.lineWidth = 1
      const fsz = Math.max(9, Math.min(12, chH * 1.15))
      ctx.font = "500 " + fsz.toFixed(1) + mono
      const lab = ox + fw + 12
      FACE_MARKS.forEach(([name, fx, fy, fW, fH], m) => {
        const bx = ox + fx * fw + Math.sin(t / 300 + m) * 1.5
        const by = oy + fy * fh + Math.cos(t / 360 + m) * 1.5
        const bw = fW * fw
        const bh = fH * fh
        ctx.strokeRect(bx, by, bw, bh)
        if (m === 0) return
        const ly = oy + fh * (0.14 + m * 0.2)
        ctx.setLineDash([2, 3])
        ctx.beginPath()
        ctx.moveTo(bx + bw, by + bh / 2)
        ctx.lineTo(lab - 4, ly + fsz * 0.6)
        ctx.stroke()
        ctx.setLineDash([])
        const v = 0.42 + 0.08 * Math.sin(t / 500 + m * 2)
        ctx.fillText('["' + name + '"] ' + v.toFixed(7), lab, ly)
        ctx.fillText((0.5 + 0.1 * Math.cos(t / 420 + m)).toFixed(7), lab, ly + fsz * 1.25)
      })
    }
    ctx.globalAlpha = 1
  })

  // portal: a black ellipse ringed with light streaks that swallows the screen
  React.useEffect(() => {
    const cv = portalRef.current
    const root = rootRef.current
    if (!cv || !root) return
    const k = boot.portal
    const ctx = cv.getContext("2d")
    if (!ctx) return
    if (k < 0 || t >= T.os) { ctx.clearRect(0, 0, cv.width, cv.height); return }
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const w = root.clientWidth
    const h = root.clientHeight
    if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr) }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.fillStyle = "#000"
    ctx.fillRect(0, 0, w, h)
    if (k >= 0.985) return
    const { rx, ry } = portalSize(k, w, h)
    const cx = w / 2
    const cy = h / 2
    const r = rng(5)
    const appear = clamp(k / 0.15)
    ctx.strokeStyle = "#f4f1e6"
    ctx.lineCap = "round"
    for (let i = 0; i < 2400; i++) {
      const a = r() * Math.PI * 2
      const speed = 0.4 + r() * 1.2
      const life = (r() + k * speed * 2.2) % 1
      const d0 = 1.005 + life * life * 1.5
      const len = (0.025 + r() * 0.14) * (0.5 + life * 1.2)
      const ca = Math.cos(a)
      const sa = Math.sin(a)
      ctx.globalAlpha = appear * (1 - life) * (0.35 + r() * 0.65)
      ctx.lineWidth = 0.6 + r() * 1.1
      ctx.beginPath()
      ctx.moveTo(cx + ca * rx * d0, cy + sa * ry * d0)
      ctx.lineTo(cx + ca * rx * (d0 + len), cy + sa * ry * (d0 + len))
      ctx.stroke()
    }
    ctx.globalAlpha = appear
    const glow = ctx.createRadialGradient(cx, cy, Math.min(rx, ry) * 0.9, cx, cy, Math.max(rx, ry) * 1.25)
    glow.addColorStop(0, "rgba(244,241,230,0.42)")
    glow.addColorStop(0.35, "rgba(244,241,230,0.12)")
    glow.addColorStop(1, "rgba(244,241,230,0)")
    ctx.fillStyle = glow
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = 1
    ctx.fillStyle = "#000"
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = "rgba(244,241,230," + (0.85 * appear).toFixed(3) + ")"
    ctx.lineWidth = 2.2
    ctx.shadowColor = "rgba(255,252,240,0.9)"
    ctx.shadowBlur = 16
    ctx.stroke()
    ctx.shadowBlur = 0
  })

  // keep the shell pinned to its newest line while it streams
  React.useEffect(() => {
    const p = paneRef.current
    if (p && !reduced && secT < end + 400) p.scrollTop = p.scrollHeight
  })
  React.useEffect(() => {
    const p = paneRef.current
    if (p) p.scrollTop = p.scrollHeight
  }, [lines, cleared])

  const th = THEMES[preview >= 0 ? preview : theme].v
  const vars = {
    "--bg": th[0], "--fg": th[1], "--dim": th[2], "--faint": th[3], "--acc": th[4], "--acc2": th[5], "--acc3": th[6], "--hi": th[7],
    height, ...style,
  } as React.CSSProperties

  const appear = (at: number, dur = 380) => (inBoot ? 0 : reduced ? 1 : easeOut(clamp((os - at) / dur)))
  const st = STATUS[SECTIONS[sec].id]
  const shown = scriptAt(steps, secT)
  const scriptDone = secT >= end
  const typingCmd = shown.findIndex((v, i) => "c" in steps[i] && v >= 0 && v < (steps[i] as { c: string }).c.length)

  const say = (node: React.ReactNode) => node
  const run = (raw: string) => {
    const cmd = raw.trim()
    if (cmd) { hist.current.push(cmd); histAt.current = -1 }
    const r = parseCmd(cmd)
    let out: React.ReactNode = null
    switch (r.kind) {
      case "empty":
        break
      case "help":
        out = (
          <div className="wt-out wt-help">
            {[
              ["ls", "list folders"], ["cd <dir>", "open a folder (or just type its name)"], ["whoami", "who this is"],
              ["theme <name>", "recolour: " + THEME_IDS.join(", ")], ["mail", "write to me"], ["date", "today"],
              ["clear", "clear the screen"], ["boot", "replay the boot"], ["face", "run the face tracker"],
            ].map(([c, d]) => <div key={c}><b>{c}</b><span className="wt-dim">{d}</span></div>)}
            <p className="wt-dim wt-help-note">tab completes · ↑ ↓ history · scroll or drag the wheel</p>
          </div>
        )
        break
      case "ls":
        out = (
          <div className="wt-out wt-dirs">
            {SECTIONS.map((s2, i) => <button key={s2.id} type="button" className="wt-dir" onClick={() => go(i, true)}>{s2.dir}</button>)}
          </div>
        )
        break
      case "cd":
        if (r.dir >= 0) { go(r.dir, true); out = say(<div className="wt-out wt-dim">→ ~/{DIRS[r.dir]}</div>) }
        else out = <div className="wt-out wt-err">cd: no such directory: {r.arg}</div>
        break
      case "theme":
        if (r.theme >= 0) { setTheme(r.theme); out = <div className="wt-out wt-dim">colorscheme {THEME_IDS[r.theme]}</div> }
        else out = (
          <div className="wt-out wt-dirs">
            {THEMES.map((th2, i) => <button key={th2.id} type="button" className="wt-dir" onClick={() => setTheme(i)} onPointerEnter={() => setPreview(i)} onPointerLeave={() => setPreview(-1)}>{th2.id}</button>)}
          </div>
        )
        break
      case "whoami":
        out = <div className="wt-out">{BIO.map((l) => <div key={l}>{l}</div>)}</div>
        break
      case "mail":
        out = <div className="wt-out wt-links"><a href={"mailto:" + email}>{email}</a></div>
        break
      case "date":
        out = <div className="wt-out">{new Date().toString().slice(0, 24)}</div>
        break
      case "echo":
        out = <div className="wt-out">{r.arg}</div>
        break
      case "clear":
        setLines([])
        setCleared(true)
        setInput("")
        return
      case "boot":
      case "face":
        if (reduced) { out = <div className="wt-out wt-dim">skipped: your system asks for reduced motion</div>; break }
        setReplay(true)
        live.current.now = r.kind === "face" ? T.faceCmd : 0
        live.current.rebase = live.current.now
        setNow(live.current.now)
        setSecAt(T.os + 600)
        setInput("")
        return
      case "sudo":
        out = <div className="wt-out wt-err">kedhar is not in the sudoers file. This incident will be reported.</div>
        break
      default:
        out = <div className="wt-out"><span className="wt-err">fish: Unknown command: {r.arg}</span> <span className="wt-dim">· try help</span></div>
    }
    setLines((ls) => [...ls, { cmd, out }])
    setInput("")
  }
  const onShellKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    live.current.touched = true
    if (e.key === "Enter") { e.preventDefault(); run(input) }
    else if (e.key === "Tab") {
      e.preventDefault()
      const c = complete(input)
      setInput(c.line)
      if (c.hits.length) setLines((ls) => [...ls, { cmd: input, out: <div className="wt-out wt-dim">{c.hits.join("   ")}</div> }])
    } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault()
      const H2 = hist.current
      if (!H2.length) return
      let k = histAt.current < 0 ? H2.length : histAt.current
      k = e.key === "ArrowUp" ? Math.max(0, k - 1) : k + 1
      if (k >= H2.length) { histAt.current = -1; setInput("") } else { histAt.current = k; setInput(H2[k]) }
    } else if (e.key === "l" && e.ctrlKey) { e.preventDefault(); setLines([]); setCleared(true) }
  }
  const focusShell = (e: React.PointerEvent) => {
    const tg = e.target as Element
    if (tg.closest("a,button,input,.wt-chart-svg,.wt-cal-g")) return
    if (window.getSelection && String(window.getSelection())) return
    inputRef.current?.focus({ preventScroll: true })
  }

  const renderScript = (id: SectionId, vis: number[], tt: number) => {
    const ss = SCRIPTS[id]
    const plan = scriptPlan(ss)
    return ss.map((s, i) => {
      if (vis[i] < 0) return null
      if ("c" in s)
        return (
          <div key={i} className="wt-cmd">
            <div className="wt-prompt"><span className="wt-user">kedhar@dev</span> <span className="wt-dim">~</span></div>
            <div>
              <span className="wt-caret">›</span> {s.c.slice(0, vis[i])}
              {i === typingCmd ? <span className="wt-cursor" /> : null}
            </div>
          </div>
        )
      return (
        <Out key={i} id={s.o} n={vis[i]} t={tt - plan[i].start} theme={theme} setTheme={setTheme} setPreview={setPreview} base={assetBase} email={email} githubHref={githubHref} ridge={ridge} />
      )
    })
  }

  const leavingVis = leaving >= 0 ? scriptAt(SCRIPTS[SECTIONS[leaving].id], 1e9) : []

  return (
    <div
      ref={rootRef}
      className={"wt-root" + (inBoot ? " wt-booting" : "") + (className ? " " + className : "")}
      style={vars}
      tabIndex={-1}
    >
      <style>{CSS}</style>

      <header className="wt-nav" style={{ opacity: inBoot ? 1 - boot.fade : appear(0) }}>
        <a className="wt-logo" href="#" onClick={(e) => e.preventDefault()}>
          <span className="wt-logo-m">{monogram}</span>{domain}
        </a>
        <a className="wt-nav-r" href={githubHref}>github</a>
      </header>

      {inBoot ? (
        <div className="wt-main wt-main-boot" style={{ opacity: 1 - boot.fade }}>
          <div className="wt-editor" ref={editorRef} style={{ "--sp": boot.split } as React.CSSProperties}>
            {boot.shell !== null ? (
              <div className="wt-shell">
                <span className="wt-dim">~</span> <span className="wt-caret">›</span> {boot.shell}<span className="wt-cursor" />
              </div>
            ) : (
              <>
                <div className="wt-panes" style={{ gridTemplateColumns: (1 - boot.split * 0.38) + "fr " + boot.split * 0.62 + "fr" }}>
                  <div className="wt-buf" style={{ opacity: 1 - boot.face * 0.86 }}>
                    <div className="wt-buf-title wt-dim">-- ~/kedhar/desk.tsx --</div>
                    {(() => {
                      const lines = CODE.slice(0, boot.lines)
                      const withComment = boot.comment || boot.mode === "INSERT" ? [...lines.slice(0, COMMENT_AT), "        " + boot.comment, ...lines.slice(COMMENT_AT)] : lines
                      const cur = boot.mode === "INSERT" ? COMMENT_AT : Math.min(withComment.length - 1, 16)
                      return withComment.map((l, i) => (
                        <div key={i} className={"wt-line" + (i === cur ? " wt-line-cur" : "")}>
                          <span className="wt-ln">{i + 1}</span>
                          <span className="wt-src"><Code line={l} />{i === cur && boot.mode === "INSERT" ? <span className="wt-cursor" /> : null}</span>
                        </div>
                      ))
                    })()}
                  </div>
                  {boot.split > 0.01 ? (
                    <div className="wt-buf wt-buf-2" style={{ opacity: boot.split }}>
                      <div className="wt-buf-title wt-dim">-- README.md --</div>
                      {README.map((l, i) => (
                        <div key={i} className="wt-line"><span className="wt-ln">{i + 1}</span><span className="wt-src wt-md">{l}</span></div>
                      ))}
                    </div>
                  ) : null}
                </div>
                <div className="wt-statusline">
                  <span className={"wt-mode" + (boot.mode === "INSERT" ? " wt-mode-i" : "")}>{boot.mode}</span>
                  <span className="wt-path">~/kedhar/desk.tsx</span>
                  <span className="wt-dim wt-pos">{boot.mode === "INSERT" ? "23:" + (boot.comment.length + 9) : "17:1"} · any key skips</span>
                </div>
                <div className="wt-cmdline">{boot.cmdline}{boot.cmdline.startsWith(":") && boot.cmdline.length < 24 && (t < T.faceIn || t >= T.split) ? <span className="wt-cursor" /> : null}</div>
              </>
            )}
            <canvas ref={faceRef} className="wt-face" aria-hidden="true" />
          </div>
          <div className="wt-eyecol" style={{ opacity: clamp((t - T.lines) / 500) }}>
            <pre ref={eyeReadRef} className="wt-eyeread" aria-hidden="true" />
            <canvas ref={eyeRef} className="wt-eye" aria-hidden="true" />
          </div>
        </div>
      ) : (
        <div className="wt-main">
          <div
            className="wt-rail"
            ref={railRef}
            onPointerDown={onRailDown}
            onPointerMove={onRailMove}
            onPointerUp={onRailUp}
            onPointerCancel={onRailUp}
            role="tablist"
            aria-label="Folders"
          >
            {SPLATS.map((s, b) => (
              <svg key={b} className="wt-splat" viewBox="-84 -80 88 160" aria-hidden="true" style={{ top: s.cy * 100 + "%", opacity: appear(300 + b * 120, 600) }}>
                <g className={"wt-splat-g wt-sw" + b}>
                  {s.lines.map((l, i) => <line key={i} x1={l[0]} y1={l[1]} x2={l[2]} y2={l[3]} strokeWidth={l[4]} />)}
                  {s.dots.map((d, i) => <circle key={"d" + i} cx={d[0]} cy={d[1]} r={d[2]} />)}
                </g>
              </svg>
            ))}
            <div className="wt-wheel" ref={wheelRef}>
              {SECTIONS.map((s, i) => {
                const d = wheelOffset(i, sec, SECTIONS.length)
                const a = appear(120 + i * 70)
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={d === 0}
                    aria-label={"Open " + s.dir}
                    className="wt-card"
                    data-near={d === 0 ? "1" : "0"}
                    data-a={a}
                    style={{ "--d": d } as React.CSSProperties}
                    onClick={() => { if (drag.current.moved === 0) go(i, true) }}
                  >
                    <span className="wt-card-art"><CardArt id={s.id} mono={monogram} /></span>
                    <span className="wt-card-label">{s.dir}</span>
                  </button>
                )
              })}
              <span className="wt-wheel-arrow" style={{ opacity: appear(500) }}>▸</span>
            </div>
          </div>

          <section className="wt-pane" style={{ clipPath: "inset(0 " + (1 - appear(200, 500)) * 100 + "% 0 0)" }}>
            <div className="wt-pane-h">
              <span className="wt-dim">{SECTIONS[sec].id === "whoami" ? "fish — ~ · " + handle : SECTIONS[sec].dir + " — " + (sec === 1 ? "6 themes · 6 built-in" : sec === 2 ? "stack" : sec === 3 ? "3 talks" : "Client 1 · Client 2 · Client 3")}</span>
            </div>
            <div className="wt-term" ref={paneRef} onPointerUp={focusShell}>
              {leaving >= 0 ? (
                <div className="wt-script wt-out-leave">{renderScript(SECTIONS[leaving].id, leavingVis, 1e9)}</div>
              ) : (
                <div className="wt-script">
                  {cleared ? null : renderScript(SECTIONS[sec].id, shown, secT)}
                  {scriptDone || reduced ? (
                    <>
                      {lines.map((l, i) => (
                        <div key={"u" + i} className="wt-cmd">
                          <div className="wt-prompt"><span className="wt-user">kedhar@dev</span> <span className="wt-dim">~/{SECTIONS[sec].id === "whoami" ? "" : SECTIONS[sec].id}</span></div>
                          <div><span className="wt-caret">›</span> {l.cmd}</div>
                          {l.out}
                        </div>
                      ))}
                      <div className="wt-cmd">
                        <div className="wt-prompt"><span className="wt-user">kedhar@dev</span> <span className="wt-dim">~/{SECTIONS[sec].id === "whoami" ? "" : SECTIONS[sec].id}</span></div>
                        <label className={"wt-inrow" + (focused ? " wt-focus" : "")}>
                          <span className="wt-caret">›</span> <span className="wt-typed">{input}</span>
                          <span className="wt-cursor wt-blink" />
                          {!input && !focused ? <span className="wt-hint">type help, or click a folder</span> : null}
                          <input
                            ref={setInputEl}
                            className="wt-input"
                            value={input}
                            onChange={(e) => { setInput(e.target.value); histAt.current = -1 }}
                            onKeyDown={onShellKey}
                            onFocus={() => { setFocused(true); keepFocus.current = true; live.current.touched = true }}
                            onBlur={() => { setFocused(false); window.setTimeout(() => { if (document.activeElement !== inputRef.current && document.activeElement !== document.body) keepFocus.current = false }, 0) }}
                            aria-label="Shell command"
                            autoComplete="off"
                            autoCapitalize="off"
                            autoCorrect="off"
                            spellCheck={false}
                            enterKeyHint="go"
                          />
                        </label>
                      </div>
                    </>
                  ) : null}
                </div>
              )}
            </div>
          </section>

          <div className="wt-eyecol" style={{ opacity: appear(500) }}>
            <pre ref={eyeReadRef} className="wt-eyeread" aria-hidden="true" />
            <canvas ref={eyeRef} className="wt-eye" aria-hidden="true" />
          </div>
        </div>
      )}

      <footer className="wt-status" style={{ opacity: appear(400) }}>
        <div className="wt-status-id">
          <div className="wt-dim">{today}</div>
          <div className="wt-dim">scroll · drag the wheel</div>
          <div className="wt-status-name">{name.toUpperCase()}</div>
          <div className="wt-status-cmd">{st.cmd}</div>
        </div>
        <div className="wt-cells">
          {st.cells.map(([k, v]) => (
            <div key={k} className="wt-cell"><span>{k}</span><b>{v}</b></div>
          ))}
          <div className="wt-cell"><span>eye</span><b ref={eyeStateRef}>focused</b></div>
          <div className="wt-cell"><span>shell</span><b ref={ghostStateRef}>idle</b></div>
        </div>
      </footer>

      <div className="wt-hands" style={{ opacity: inBoot ? clamp((t - T.lines) / 500) * (1 - boot.fade) : appear(600) }} aria-hidden="true">
        <svg ref={handsRef} viewBox="0 0 520 120" className="wt-hands-svg">
          {KEYROWS.map((row, ri) =>
            row.split(" ").map((k, ci) => {
              const p = keyXY(ri, ci)
              const key = k === "enter" ? "enter" : k
              const f = k === "enter" ? 9 : fingerOf(ri, ci)
              return (
                <text key={ri + "-" + ci} x={p.x} y={p.y} data-k={key} data-f={f} data-x={p.x + 2} data-y={p.y} className="wt-key">{k}</text>
              )
            })
          )}
          <text x={keyXY(3, 11).x} y={keyXY(3, 0).y} data-k=" " data-f={4} data-x={keyXY(3, 11).x + 10} data-y={keyXY(3, 0).y} className="wt-key">space</text>
          {[0, 1].map((h) => {
            const w = handPt(h, [0, 0])
            const mcps = HAND.map((f) => handPt(h, f[0]))
            return (
              <g key={h}>
                <rect x={HAND_X[h] - 44} y={HAND_Y - 63} width={88} height={64} className="wt-hand-box" />
                <text x={h ? HAND_X[h] + 50 : HAND_X[h] - 50} y={HAND_Y - 4} className="wt-key wt-hand-read" textAnchor={h ? "start" : "end"}>{'["hand:' + (h ? "R" : "L") + '"] 0.45' + (h ? "29" : "37")}</text>
                <polyline points={[w, mcps[0]].map((q) => q.join(",")).join(" ")} className="wt-finger" />
                <polyline points={[w, mcps[1], mcps[2], mcps[3], mcps[4], w].map((q) => q.join(",")).join(" ")} className="wt-finger" />
                <circle cx={w[0]} cy={w[1]} r={2} className="wt-joint" />
                {HAND.map((f, fi) => {
                  const g = h ? 5 + fi : 4 - fi
                  const pts = f.map((q) => handPt(h, q))
                  return (
                    <g key={fi}>
                      <polyline data-g={g} points={pts.map((q) => q.join(",")).join(" ")} className="wt-finger" />
                      {pts.map((q, j) => <circle key={j} data-j={j} cx={q[0]} cy={q[1]} r={j === 3 ? 1.9 : 1.4} className="wt-joint" />)}
                    </g>
                  )
                })}
              </g>
            )
          })}
        </svg>
      </div>

      <svg ref={leaderRef} className="wt-leader" aria-hidden="true">
        <line x1="0" y1="0" x2="0" y2="0" />
        <rect width="10" height="10" />
        <path d="M0 0 L0 13 L3.5 10 L6 15.5 L8 14.6 L5.6 9.3 L10 9.3 Z" />
      </svg>

      <canvas ref={portalRef} className="wt-portal" aria-hidden="true" style={{ display: boot.portal >= 0 && inBoot ? "block" : "none" }} />
    </div>
  )
}

/* ---------------------------------------------------------------------- css */

const MONO = "ui-monospace,'SF Mono','JetBrains Mono','Cascadia Mono',Menlo,Consolas,monospace"

const CSS =
  ".wt-root{--g:clamp(16px,2.6vw,40px);--px:max(var(--g),calc((100% - 1240px) / 2));--rail:clamp(160px,15vw,226px);--eyew:clamp(140px,14vw,210px);position:relative;width:100%;min-height:440px;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;background:var(--bg);color:var(--fg);font-family:" + MONO + ";font-size:clamp(11px,calc(.42vw + 7.2px),14px);line-height:1.5;overflow:hidden;outline:none;transition:background-color .45s,color .45s;-webkit-font-smoothing:antialiased}" +
  ".wt-root *{box-sizing:border-box}.wt-booting .wt-status{display:none}" +
  ".wt-root img{max-width:none;display:block}" +
  ".wt-root :where(a,button){color:inherit;font:inherit;text-decoration:none;background:none;border:0;padding:0;margin:0;cursor:pointer}" +
  ".wt-root :where(figure,pre){margin:0}" +
  ".wt-dim{color:var(--dim)}" +
  ".wt-n{color:var(--acc3);font-weight:500}" +
  ".wt-u{color:var(--acc3);text-decoration:underline;text-underline-offset:3px}" +
  ".wt-nav{display:flex;align-items:center;justify-content:space-between;padding:16px var(--px) 10px}" +
  ".wt-logo{display:flex;align-items:center;gap:8px;font-weight:600;letter-spacing:.01em}" +
  ".wt-logo-m{display:inline-grid;place-items:center;height:18px;padding:0 4px;background:var(--fg);color:var(--bg);font-size:10px;font-weight:800;letter-spacing:-.02em}" +
  ".wt-nav-r{color:var(--dim)}" +
  ".wt-root .wt-nav-r:hover{color:var(--fg)}" +
  // main grid
  ".wt-main{display:grid;grid-template-columns:var(--rail) minmax(0,1fr) var(--eyew);gap:clamp(12px,1.6vw,24px);padding:4px var(--px) 0;min-height:0}" +
  ".wt-main-boot{grid-template-columns:minmax(0,1fr) var(--eyew)}" +
  // boot editor
  ".wt-editor{position:relative;container-type:size;min-height:0;line-height:1.42;padding-left:calc(var(--rail) * .25)}.wt-editor>*{font-size:clamp(7px,min(calc(100cqw / (40 + var(--sp,0) * 26)),calc(100cqh / 50)),14px)}" +
  ".wt-shell{padding-top:2px}" +
  ".wt-panes{display:grid;gap:0;transition:none}" +
  ".wt-buf{min-width:0;overflow:hidden;white-space:pre}" +
  ".wt-buf-2{border-left:1px solid var(--faint);padding-left:1.2em}" +
  ".wt-buf-title{margin-bottom:.2em;opacity:.6}" +
  ".wt-line{display:flex;gap:1.4em}" +
  ".wt-ln{width:2.2ch;text-align:right;color:var(--dim);opacity:.55;flex:none}" +
  ".wt-line-cur .wt-ln{color:var(--fg);opacity:1}" +
  ".wt-src{min-width:0}" +
  ".wt-md{color:var(--fg)}" +
  ".wt-tk-k{color:var(--acc)}.wt-tk-s{color:var(--acc2)}.wt-tk-t{color:var(--fg);font-weight:600}.wt-tk-c{color:var(--dim);font-style:italic}.wt-tk-p{color:var(--dim)}.wt-tk-x{color:var(--fg)}" +
  ".wt-statusline{display:flex;gap:1em;align-items:center;margin-top:.45em;white-space:nowrap}" +
  ".wt-mode{background:var(--hi);color:var(--bg);padding:0 .5em;font-weight:700}" +
  ".wt-mode-i{background:var(--acc2)}" +
  ".wt-path{min-width:0;overflow:hidden;text-overflow:ellipsis}" +
  ".wt-pos{margin-left:auto}" +
  ".wt-cmdline{min-height:1.42em;white-space:pre}" +
  ".wt-face{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
  ".wt-cursor{display:inline-block;width:.6em;height:1.1em;vertical-align:-.18em;background:var(--fg);margin-left:1px}" +
  ".wt-blink{animation:wt-blink 1s steps(1) infinite}" +
  "@keyframes wt-blink{50%{opacity:0}}" +
  ".wt-caret{color:var(--acc3)}" +
  // eye
  ".wt-eyecol{display:flex;flex-direction:column;align-items:flex-end;gap:2px;min-width:0;padding-top:clamp(4px,2vh,24px)}" +
  ".wt-eye{display:block;width:100%;max-width:230px;aspect-ratio:1.45;height:auto}" +
  ".wt-eyeread{font-family:inherit;font-size:9px;line-height:1.35;color:var(--dim);min-height:4.1em;white-space:pre;text-align:right}" +
  // rail
  ".wt-rail{position:relative;min-height:0;touch-action:none;user-select:none;perspective:700px}" +
  ".wt-splat-g{transform-box:fill-box;transform-origin:100% 50%;animation:wt-sway 3.2s ease-in-out infinite alternate}.wt-sw1{animation-duration:2.6s;animation-delay:-1s}.wt-sw2{animation-duration:3.8s;animation-delay:-2s}" +
  "@keyframes wt-sway{from{transform:rotate(-2.5deg) scaleY(.96)}to{transform:rotate(2.5deg) scaleY(1.04)}}" +
  ".wt-splat{transform:scaleX(calc(1 + var(--spin,0) * .9));transform-origin:100% 50%;transition:transform .12s linear;position:absolute;left:calc(16% - 78px);width:88px;height:160px;margin-top:-80px;overflow:visible;stroke:var(--fg);fill:var(--fg);stroke-linecap:round;pointer-events:none}.wt-splat circle{stroke:none}" +
  ".wt-wheel{position:absolute;inset:0;transform-style:preserve-3d;transform:rotateY(-14deg);pointer-events:none}.wt-card{pointer-events:auto}" +
  ".wt-card{position:absolute;left:16%;top:50%;width:80%;max-width:190px;aspect-ratio:1.5;margin-top:calc(var(--rail) * -.27);display:flex;flex-direction:column;justify-content:space-between;padding:7px;border:1px solid var(--faint);background:var(--bg);color:var(--dim);transform:translateZ(calc(var(--rail) * -1)) rotateX(calc(var(--d) * -32deg)) translateZ(var(--rail));transition:border-color .25s,color .25s,translate .25s cubic-bezier(.2,.8,.2,1),background-color .25s;backface-visibility:hidden;text-align:left;cursor:pointer}" +
  ".wt-card[data-near='1']{border-color:var(--fg);color:var(--fg);box-shadow:0 0 0 1px var(--fg)}" +
  ".wt-card-art{flex:1;display:grid;place-items:center;min-height:0}" +
  ".wt-card-label{font-size:10px;line-height:1.2}" +
  ".wt-wheel-arrow{position:absolute;left:calc(16% + min(80%,190px) + 6px);top:50%;transform:translateY(-50%);color:var(--fg);font-size:12px}" +
  ".wt-card-mono{font-size:clamp(26px,3.2vw,46px);font-weight:800;letter-spacing:-.04em;color:var(--fg)}" +
  ".wt-card-th{display:grid;gap:8px;width:86%}" +
  ".wt-card-dash{display:block;height:0;border-top:2px dashed var(--fg)}" +
  ".wt-card-th>span{display:flex;height:9px}.wt-card-th>span i{flex:1}" +
  ".wt-card-grid{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;width:82%}" +
  ".wt-card-grid svg{display:block;width:100%;aspect-ratio:1;fill:var(--fg);fill-rule:evenodd}" +
  ".wt-card-globe{width:46%;fill:none;stroke:var(--fg);stroke-width:1.2}" +
  ".wt-card-lines{display:grid;gap:4px;width:80%}.wt-card-lines i{display:block;height:3px;background:var(--fg);opacity:.8}" +
  // pane
  ".wt-pane{position:relative;display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0;min-width:0;border-left:1px solid var(--faint);border-bottom:1px solid var(--faint);padding-left:clamp(12px,1.4vw,20px)}" +
  ".wt-pane-h{padding:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
  ".wt-term{min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding:14px 0 10px;container-type:size;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 14px);mask-image:linear-gradient(to bottom,transparent 0,#000 14px)}" +
  ".wt-term::-webkit-scrollbar{display:none}" +
  ".wt-script{display:grid;gap:8px;align-content:start}" +
  ".wt-out-leave{animation:wt-leave .24s ease-in forwards}" +
  "@keyframes wt-leave{to{opacity:0;transform:translateY(-10px)}}" +
  ".wt-cmd{display:grid}" +
  ".wt-inrow{position:relative;display:flex;align-items:center;gap:0;min-height:1.5em;cursor:text}" +
  ".wt-inrow .wt-caret{margin-right:.6ch}.wt-typed{white-space:pre}" +
  ".wt-inrow .wt-cursor{opacity:.45}.wt-focus .wt-cursor{opacity:1}" +
  ".wt-hint{color:var(--dim);margin-left:1ch;font-style:italic;opacity:.8}" +
  ".wt-input{position:absolute;inset:0;width:100%;opacity:0;border:0;padding:0;margin:0;background:transparent;color:transparent;font:inherit;caret-color:transparent;outline:none}" +
  ".wt-help-note{margin:4px 0 0}.wt-help{display:grid;gap:1px}.wt-help>div{display:grid;grid-template-columns:15ch minmax(0,1fr);gap:8px}.wt-help b{font-weight:500;color:var(--acc)}" +
  ".wt-dirs{display:flex;flex-wrap:wrap;gap:4px 14px}.wt-root .wt-dir{color:var(--acc3);padding:0 3px;margin:0 -3px;transition:background-color .15s,color .15s}" +
  ".wt-err{color:var(--acc3)}" +
  ".wt-root .wt-links a{padding:0 3px;margin:0 -3px;transition:background-color .15s,color .15s}" +
  ".wt-user{color:var(--fg)}" +
  ".wt-out{min-width:0}" +
  ".wt-kv{display:grid;gap:1px}" +
  ".wt-kv-row{display:grid;grid-template-columns:11ch 6ch minmax(0,1fr);gap:8px}" +
  ".wt-links{display:flex;flex-wrap:wrap;gap:6px 18px}" +
  ".wt-root .wt-links a{color:var(--acc3);text-decoration:underline;text-underline-offset:3px}" +
  ".wt-root .wt-links a:hover{color:var(--fg)}" +
  // chart
  ".wt-chart{display:grid;grid-template-columns:minmax(0,1fr) 170px;gap:12px;border:1px solid var(--faint);padding:8px 10px}" +
  ".wt-chart-cap{color:var(--dim);font-size:10px}.wt-chart-cap b{color:var(--fg)}" +
  ".wt-chart-plot{min-width:0}" +
  ".wt-chart-svg{display:block;width:100%;height:clamp(96px,calc(100cqh - 34em),300px)}" +
  ".wt-ridge{fill:none;stroke:var(--fg);stroke-width:.9;opacity:.9}.wt-ridge-hot{stroke:var(--acc);stroke-width:1.8;opacity:1}.wt-sec{transition:transform .12s ease-out}.wt-cross{stroke:var(--dim);stroke-width:.7;stroke-dasharray:2 3}.wt-echo-dot{fill:var(--acc)}.wt-live-tag{color:var(--acc)}" +
  ".wt-ridge-fill{fill:var(--bg)}" +
  ".wt-dim-line{stroke:var(--dim);stroke-width:.6}.wt-dash{stroke:var(--fg);stroke-dasharray:6 3 1 3;stroke-width:.7}" +
  ".wt-root-line{stroke:var(--fg);stroke-width:1.15;stroke-linecap:round}" +
  ".wt-svgt{fill:var(--dim);font-size:11px;font-family:inherit}.wt-svgt-b{fill:var(--fg);font-size:12px}" +
  ".wt-chart-side{display:grid;align-content:start;gap:2px;font-size:10px}" +
  ".wt-side-h,.wt-side-row,.wt-side-tag{display:flex;justify-content:space-between;gap:8px}" +
  ".wt-side-h{color:var(--fg)}.wt-side-hd{color:var(--fg);margin-top:6px}" +
  ".wt-side-row span{color:var(--dim)}.wt-side-row b{font-weight:500}" +
  ".wt-side-tag{margin-top:8px;border:1px solid var(--faint);padding:4px 6px}.wt-side-tag span:last-child{color:var(--dim)}" +
  ".wt-area{display:block;width:100%;height:34px;border:1px solid var(--faint)}" +
  ".wt-area-fill{fill:var(--acc);opacity:.55}" +
  // themes
    ".wt-themes{display:grid;grid-template-columns:repeat(3,minmax(0,170px));gap:12px}" +
  ".wt-theme{position:relative;display:grid;gap:8px;padding:10px;border:1px solid;aspect-ratio:1.45;align-content:space-between;text-align:left;transition:transform .2s,border-color .2s}" +
  ".wt-theme-bars{display:grid;gap:5px}.wt-theme-bars i{display:block;height:4px}" +
  ".wt-theme-sw{position:absolute;right:10px;top:10px;width:12px;height:12px}" +
  ".wt-theme-name{font-size:10px}" +
  ".wt-theme-ok{position:absolute;right:28px;top:6px;font-size:12px}.wt-theme-try{position:absolute;right:10px;bottom:9px;font-size:9px;opacity:0;transition:opacity .2s}" +
  "@media (hover:hover) and (pointer:fine){.wt-root .wt-theme:hover{transform:translateY(-3px)}.wt-root .wt-theme:hover .wt-theme-try{opacity:1}.wt-root .wt-card:hover{color:var(--fg);border-color:var(--dim);translate:8px 0}.wt-root .wt-card[data-near='1']:hover{border-color:var(--fg)}.wt-root .wt-dir:hover,.wt-root .wt-links a:hover{color:var(--bg);background:var(--acc3)}.wt-root .wt-photo:hover{transform:translateY(-4px);border-color:var(--dim)}.wt-root .wt-photo:hover img{filter:none}.wt-root .wt-chart-svg{cursor:crosshair}.wt-root .wt-rail{cursor:grab}}" +
  // stack
  ".wt-bars{display:grid;gap:1px}" +
  ".wt-bar-row{display:grid;grid-template-columns:11ch minmax(0,180px) 9ch;gap:10px;align-items:center}" +
  ".wt-bar{display:block;height:8px;background:var(--faint)}.wt-bar i{display:block;height:100%;background:var(--acc2)}" +
  ".wt-tools{display:grid;grid-template-columns:repeat(3,minmax(0,170px));gap:2px 16px}" +
  ".wt-tool{display:grid;grid-template-columns:14px minmax(0,1fr) 3ch;gap:6px;align-items:center}" +
  ".wt-ico{display:block;width:12px;height:12px;fill:var(--fg);fill-rule:evenodd}" +
  ".wt-tools-note{grid-column:1/-1;margin-top:2px}" +
  ".wt-cal{display:grid;grid-template-columns:4ch minmax(0,1fr);grid-template-rows:auto auto;gap:4px 6px;margin-top:6px;max-width:520px}" +
  ".wt-cal-m{grid-column:2;display:flex;justify-content:space-between;color:var(--dim);font-size:9px}" +
  ".wt-cal-d{display:grid;grid-template-rows:repeat(7,1fr);color:var(--dim);font-size:8px;line-height:1}" +
  ".wt-cal-g{display:grid;grid-template-columns:repeat(47,minmax(0,1fr));grid-template-rows:repeat(7,auto);gap:2px}" +
  ".wt-cal-g i,.wt-cal-key i{display:block;min-width:0;aspect-ratio:1;background:var(--fg)}" +
  ".wt-c-hot{outline:1.5px solid var(--acc);outline-offset:1px;opacity:1!important}.wt-cal-g{cursor:crosshair}.wt-cal-scale{display:flex;align-items:center;gap:3px}.wt-cal-read{margin-left:auto;transition:color .15s}.wt-cal-read.wt-on{color:var(--fg)}.wt-c0{opacity:.08}.wt-c1{opacity:.3}.wt-c2{opacity:.5}.wt-c3{opacity:.75}.wt-c4{opacity:1}" +
  ".wt-cal-key{display:flex;align-items:center;gap:12px;margin-top:6px;font-size:9px;max-width:520px}.wt-cal-key i{width:8px}" +
  // talks + work
  ".wt-log{display:grid;gap:6px}" +
  ".wt-log-row{display:grid;grid-template-columns:17ch minmax(0,1fr);gap:10px}" +
  ".wt-photos{display:grid;grid-template-columns:repeat(3,minmax(0,200px));gap:12px;padding-top:2px}" +
  ".wt-photo{display:grid;gap:4px;border:1px solid var(--faint);padding:5px;animation:wt-up .5s cubic-bezier(.2,.8,.2,1) both;transition:transform .3s cubic-bezier(.2,.8,.2,1),border-color .3s}.wt-photo img{filter:grayscale(.55) contrast(1.05);transition:filter .35s}" +
  ".wt-photo img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover}" +
  ".wt-photo figcaption{display:flex;justify-content:space-between;gap:6px;font-size:10px;min-width:0}" +
  "@keyframes wt-up{from{opacity:0;transform:translateY(14px)}}" +
  // status + hands + overlays
  ".wt-status{display:grid;grid-template-columns:var(--rail) minmax(0,1fr);gap:clamp(12px,1.6vw,24px);padding:10px var(--px) 6px;align-items:end}" +
  ".wt-status-id{font-size:10px;line-height:1.35}" +
  ".wt-status-name{font-size:13px;font-weight:700;letter-spacing:.06em;margin-top:4px}" +
  ".wt-status-cmd{color:var(--dim);font-size:10px}" +
  ".wt-cells{display:flex;flex-wrap:wrap;gap:6px clamp(14px,2.4vw,34px);padding-left:clamp(13px,calc(1.4vw + 1px),21px)}" +
  ".wt-cell{display:grid;gap:1px}.wt-cell span{font-size:8px;text-transform:uppercase;letter-spacing:.12em;color:var(--dim)}.wt-cell b{font-weight:500;font-size:11px}" +
  ".wt-hands{display:flex;justify-content:center;padding:2px var(--px) 8px;height:clamp(76px,13vh,124px)}" +
  ".wt-hands-svg{height:100%;width:auto;max-width:100%;overflow:visible}" +
  ".wt-key{fill:var(--dim);font-size:9px;font-weight:500;font-family:inherit;transition:fill .1s}" +
  ".wt-key-on{fill:var(--fg);font-weight:700}" +
  ".wt-hand-read{font-size:6.5px}" +
  ".wt-hand-box{fill:none;stroke:var(--faint);stroke-width:.6}" +
  ".wt-finger{fill:none;stroke:var(--fg);stroke-width:.7;stroke-linejoin:round;opacity:.8}" +
  ".wt-joint{fill:var(--fg)}" +
  ".wt-leader{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;transition:opacity .3s}" +
  ".wt-leader line{stroke:var(--dim);stroke-width:1;stroke-dasharray:3 4}" +
  ".wt-leader rect{fill:none;stroke:var(--fg);stroke-width:1}" +
  ".wt-leader path{fill:var(--fg);stroke:var(--bg);stroke-width:1}" +
  ".wt-portal{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}" +
  // compact: phones and the 21st preview frame
  "@media (max-width:760px){" +
  ".wt-root{--rail:96px;font-size:11px}" +
  ".wt-main{grid-template-columns:minmax(0,1fr);grid-template-rows:var(--rail) minmax(0,1fr);gap:8px}" +
  ".wt-main-boot{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}" +
  ".wt-main-boot .wt-eyecol{display:none}" +
  ".wt-editor{padding-left:0}.wt-editor>*{font-size:clamp(6px,min(calc(100cqw / 36),calc(100cqh / 50)),12px)}.wt-panes{grid-template-columns:minmax(0,1fr)!important}.wt-buf-2{display:none}" +
  ".wt-rail{grid-column:1;grid-row:1;perspective:none}" +
  ".wt-splat{display:none}" +
  ".wt-wheel{transform:none}" +
  ".wt-card{top:6px;left:50%;width:108px;margin:0 0 0 -54px;padding:5px;transform:translateX(calc(var(--d) * 118px)) scale(calc(1 - min(1, max(var(--d), -1 * var(--d))) * .12));transform-origin:50% 50%}" +
  ".wt-wheel-arrow{display:none}" +
  ".wt-main .wt-eyecol{position:absolute;top:4px;left:50%;width:56px;margin-left:-28px;padding:0}" +
  ".wt-eye{max-width:56px}" +
  ".wt-eyeread{display:none}" +
  ".wt-pane{grid-column:1/-1;grid-row:2;border-left:0;padding-left:0;border-top:1px solid var(--faint);padding-top:6px}" +
  ".wt-chart{grid-template-columns:minmax(0,1fr)}" +
  ".wt-chart-side{display:none}" +
  ".wt-themes,.wt-photos{grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}" +
  ".wt-tools{grid-template-columns:repeat(2,minmax(0,1fr))}" +
  ".wt-log-row{grid-template-columns:minmax(0,1fr);gap:0}" +
  ".wt-kv-row{grid-template-columns:10ch 5ch minmax(0,1fr)}" +
  ".wt-bar-row{grid-template-columns:10ch minmax(0,1fr) 8ch}" +
  ".wt-status{grid-template-columns:minmax(0,1fr);gap:6px}" +
  ".wt-status-id{display:grid;grid-template-columns:auto auto;justify-content:space-between;gap:0 12px}" +
  ".wt-status-name{margin-top:0;grid-row:1;grid-column:1}.wt-status-id>.wt-dim:first-child{grid-column:2;grid-row:1;text-align:right}.wt-status-id>.wt-dim:nth-child(2){grid-column:2;grid-row:2;text-align:right}.wt-status-cmd{grid-row:2;grid-column:1}" +
  ".wt-cells{padding-left:0;gap:4px 14px}" +
  ".wt-hands{display:none}" +
  "}" +
  "@media (max-width:760px) and (min-height:760px){.wt-hands{display:flex;height:84px;padding-top:6px}}" +
  "@media (max-height:640px){.wt-hands{display:none}}" +
  "@media (prefers-reduced-motion:reduce){.wt-root *{animation:none!important;transition:none!important}.wt-leader{display:none}.wt-splat{transform:none}}"
