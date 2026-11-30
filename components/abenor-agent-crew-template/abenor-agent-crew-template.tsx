"use client"

import * as React from "react"
import * as THREE from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"

// Abenor Agent Crew Template: a light, editorial landing page for a company that builds AI agents,
// in one file. The agents are a crew of live 3D plush characters, built here from code (sculpted
// fleece bodies, stitched seams, embroidered faces, a felt sprout and a prop each) and lit in a soft
// daylight studio. Nothing loads at runtime except the optional fonts.
//
// The hero's stage card is the lineup: scrolling the page turns the crew on a turntable, the agent
// in front is lit in full colour while the others fade back, and a ghost word behind them names the
// front agent's job. Drag the crew, use the arrows, or click an agent to bring it forward. Click the
// front agent and its board opens on top of the lineup: what it does, what it's running right now,
// its subagents, and five live 3D copies of it acting out its expression states. A hand-drawn hand
// walks that row left to right and the big agent changes with it.
//
// The rest is the house system the studio's other agent landings use, re-themed: a logo strip, how
// a crew is built (a hand-drawn pencil draws the line), security, pricing by runs a month, a wall of
// quotes, questions, a sign-up card where the crew peeks over the edge, and the footer.

export type AbGetStarted = (email?: string) => void | boolean | Promise<void | boolean>

export type AbenorAgentCrewTemplateProps = {
  /** Height of the sticky stage card; a definite length. */
  height?: string
  email?: string
  /** A stylesheet for Newsreader and Inter; null uses the system stack. */
  fontHref?: string | null
  /** Called with the email from the sign-up card, or with nothing from any other Start button. Return false (or throw) to show an error. */
  onGetStarted?: AbGetStarted
  className?: string
}

type AbProps = {
  security?: { eyebrow?: string; title?: string; text?: string; items?: { title: string; text: string; icon?: "shield" | "lock" | "key" | "eye" }[] } | null
  pricing?: { eyebrow?: string; title?: string; tiers?: AbTier[]; yearlyDiscount?: number; trust?: string } | null
  testimonials?: { eyebrow?: string; title?: string; items?: AbQuote[] } | null
  faq?: { eyebrow?: string; title?: string; items?: AbFaq[] } | null
  cta?: { title?: string; text?: string; button?: string; placeholder?: string; morning?: string; waiting?: { name: string; subject: string; tag: string }[] } | null
  footer?: { tagline?: string; columns?: { title: string; links: AbLink[] }[]; legal?: string; status?: string } | null
}

/* ---------- house content, re-written for Abenor ---------- */

const NAV = [
  {
    label: "Agents",
    items: [
      { label: "Scout", href: "#top", text: "Research, with sources you can check" },
      { label: "Scribe", href: "#top", text: "Writing that sounds like your team" },
      { label: "Keeper", href: "#top", text: "Guardrails, approvals and audit" },
      { label: "Tally, Patch and Relay", href: "#top", text: "Data, engineering and support" },
    ],
  },
  { label: "How it works", href: "#how" },
  { label: "Security", href: "#security" },
  { label: "Pricing", href: "#pricing" },
] as AbNavItem[]

const LOGOS = ["Northwind", "Lumen Labs", "Arbor", "Fable & Co", "Vesta", "Driftwood", "Kiln", "Parcelry"]

const SECURITY = [
  { icon: "shield", title: "Keeper on every run", text: "Each agent works inside the limits you set, and Keeper checks every step against them." },
  { icon: "eye", title: "A person approves the risky bits", text: "Refunds, deploys and anything outside policy wait for a human yes." },
  { icon: "lock", title: "Your data stays yours", text: "Encrypted at rest and in transit, never used to train shared models." },
  { icon: "key", title: "An audit trail in plain English", text: "Every action, who asked for it and why, readable by anyone on the team." },
] as { title: string; text: string; icon?: "shield" | "lock" | "key" | "eye" }[]

const TIERS = [
  { name: "Starter", text: "One agent, for a team trying its first real workflow.", price: 0, included: 500, features: ["One agent of your choice", "500 runs a month", "Two connected tools", "Keeper guardrails", "Email support"], button: "Start free" },
  { name: "Crew", text: "A crew of agents working across your team every day.", price: 390, included: 5000, per1000: 60, features: ["Up to six agents", "5,000 runs a month", "Unlimited tools", "Approvals and audit trail", "Weekly crew report"], button: "Start a 14-day trial", featured: true },
  { name: "Enterprise", text: "Custom agents, your cloud, your security review.", price: null, features: ["Custom agents and subagents", "Unlimited runs", "SSO, SAML and data residency", "Your VPC or on-premise", "A named crew lead"], button: "Talk to us" },
] as AbTier[]

const QUOTES = [
  { quote: "Relay answers our customers at 3am and hands the hard ones over with notes. Mornings are calm now.", name: "Sasha Moreno", role: "Head of Support", company: "Northwind" },
  { quote: "Scout's Monday brief is the first thing our whole leadership team reads.", name: "Ben Hartley", role: "Founder", company: "Arbor" },
  { quote: "Keeper asked before Patch touched production. That's the moment we trusted them.", name: "Priya Raman", role: "CTO", company: "Parcelry" },
  { quote: "Scribe writes our release notes in our voice. Nobody has edited one in a month.", name: "Jonah Wells", role: "Product Lead", company: "Lumen Labs" },
  { quote: "Tally found a billing leak in week one that paid for the year.", name: "Mei Tanaka", role: "Finance Lead", company: "Vesta" },
  { quote: "It feels like hiring a small, very polite team that never sleeps.", name: "Lucas Ferreira", role: "COO", company: "Kiln" },
  { quote: "Patch writes the test before the fix. Our flaky suite is finally green.", name: "Ella Lindqvist", role: "Engineering Manager", company: "Driftwood" },
  { quote: "The expression states sound like a gimmick until Snagged tells you exactly where a run got stuck.", name: "Tariq Hassan", role: "Ops Lead", company: "Fable & Co" },
  { quote: "We went from pilot to six agents in production in five weeks.", name: "Olivia Grant", role: "VP Operations", company: "Northwind" },
] as AbQuote[]

const FAQ = [
  { q: "What exactly does Abenor build?", a: "Agents that do real work inside your tools: research, writing, data, engineering, support and oversight. We design them with you, connect them, test them on your real work and run them." },
  { q: "Do the agents act on their own?", a: "Within the limits you set. Anything risky, like a refund, a deploy or a message to a customer outside policy, waits for a person to approve it, and Keeper logs every step." },
  { q: "What are subagents?", a: "Each agent splits its job into smaller specialists. Scout's Finder searches, its Checker verifies claims and its Digest writes the summary. You can see and tune each one." },
  { q: "What do the expression states mean?", a: "They are how an agent reports its state at a glance: Delighted when a job is done, Pondering when it's weighing options, On it while working, Recharging when idle and Snagged when it needs a hand." },
  { q: "How long does a crew take to set up?", a: "Most teams have their first agent working in a week and a full crew in four to six. We start from one workflow that eats your week." },
  { q: "Is our data safe?", a: "Yes. Data is encrypted at rest and in transit, never used to train shared models, and you can run the crew in your own cloud on Enterprise." },
] as AbFaq[]

const WAITING = [
  { name: "Patch", subject: "Deploy 482 needs your approval", tag: "Approve" },
  { name: "Relay", subject: "Refund over policy for Client 2", tag: "Review" },
  { name: "Scout", subject: "Two sources disagree on pricing", tag: "Decide" },
]

const FOOTER = [
  { title: "Agents", links: [{ label: "Scout", href: "#top" }, { label: "Scribe", href: "#top" }, { label: "Keeper", href: "#top" }, { label: "Tally, Patch, Relay", href: "#top" }] },
  { title: "Company", links: [{ label: "About" }, { label: "Customers", href: "#voices" }, { label: "Careers" }, { label: "Journal" }] },
  { title: "Resources", links: [{ label: "How it works", href: "#how" }, { label: "Questions", href: "#faq" }, { label: "Security", href: "#security" }, { label: "Contact" }] },
  { title: "Legal", links: [{ label: "Privacy" }, { label: "Terms" }, { label: "DPA" }, { label: "Status" }] },
] as { title: string; links: AbLink[] }[]

const VOLUMES = [500, 1000, 2500, 5000, 7500, 10000, 15000, 25000, 40000, 60000]

// #region crew
const STATES = [
  { id: "delighted", label: "Delighted" },
  { id: "pondering", label: "Pondering" },
  { id: "onit", label: "On it" },
  { id: "recharging", label: "Recharging" },
  { id: "snagged", label: "Snagged" },
]

type Shape = "dome" | "drop" | "loaf" | "block" | "tent" | "cloud"
type Run = { t: string; s: "done" | "run" | "queue"; at: string }
type Agent = {
  id: string
  name: string
  role: string
  word: string
  shape: Shape
  size: number
  c: string
  d: string
  blurb: string
  does: string[]
  runs: Run[]
  subs: [string, string][]
  lines: string[]
}

const AGENTS: Agent[] = [
  {
    id: "scout", name: "Scout", role: "Research agent", word: "RESEARCH", shape: "dome", size: 1, c: "#5aa9e8", d: "#1c66a8",
    blurb: "Reads the whole web so you don't have to, then comes back with three good sources and one clear answer.",
    does: ["Market scans", "Source checks", "Daily digest"],
    runs: [{ t: "Scan competitor pricing pages", s: "done", at: "09:12" }, { t: "Summarise 14 analyst reports", s: "run", at: "now" }, { t: "Morning market digest", s: "queue", at: "07:00" }],
    subs: [["Finder", "Searches, filters and de-dupes sources"], ["Checker", "Confirms each claim twice"], ["Digest", "Writes the five-line summary"]],
    lines: ["Found it, plus two backups.", "Three sources disagree. Checking a fourth.", "Scanning 214 pages, keeping 9.", "Napping until the next question.", "That page won't load. Trying the archive."],
  },
  {
    id: "scribe", name: "Scribe", role: "Writing agent", word: "WRITING", shape: "drop", size: 1, c: "#b48ae6", d: "#7040a6",
    blurb: "Turns notes, calls and half-ideas into docs, emails and posts that sound like you on a very good day.",
    does: ["Drafts in your voice", "Notes to actions", "Release notes"],
    runs: [{ t: "Draft the launch announcement", s: "done", at: "10:40" }, { t: "Meeting notes into action items", s: "run", at: "now" }, { t: "Weekly customer newsletter", s: "queue", at: "Fri" }],
    subs: [["Drafter", "Gets the first version down"], ["Editor", "Tightens, trims and fixes tone"], ["Voice", "Keeps it sounding like you"]],
    lines: ["Draft's done. It even rhymes, once.", "“Hi all” or “Hey team”?", "Writing paragraph four of six.", "Resting my pencil for a minute.", "Lost the thread. Re-reading the brief."],
  },
  {
    id: "keeper", name: "Keeper", role: "Guardian agent", word: "GUARDIAN", shape: "loaf", size: 1.18, c: "#2a9a88", d: "#136a5c",
    blurb: "Watches every run, keeps your data where it belongs and asks a person before anything risky happens.",
    does: ["Permission checks", "Audit trail", "Night watch"],
    runs: [{ t: "Permission check on 1,208 runs", s: "done", at: "11:02" }, { t: "Review Patch's production deploy", s: "run", at: "now" }, { t: "Nightly access audit", s: "queue", at: "02:00" }],
    subs: [["Gate", "Asks a human before risky steps"], ["Ledger", "Keeps a plain-English audit trail"], ["Lookout", "Spots odd logins and leaks"]],
    lines: ["All 1,208 runs clean today.", "Should Patch touch production? Asking first.", "Holding the lantern on night shift.", "Eyes half shut. Still watching.", "Blocked an odd login. Everyone's safe."],
  },
  {
    id: "tally", name: "Tally", role: "Data agent", word: "NUMBERS", shape: "block", size: 0.96, c: "#f2c23c", d: "#8a5c00",
    blurb: "Pulls numbers from every tool you use and explains what changed, in one sentence a person can read.",
    does: ["Live dashboards", "What changed", "Forecasts"],
    runs: [{ t: "Reconcile billing against the CRM", s: "done", at: "08:30" }, { t: "Weekly what-changed report", s: "run", at: "now" }, { t: "Refresh the Q4 forecast", s: "queue", at: "Mon" }],
    subs: [["Collector", "Pulls numbers from every tool"], ["Explainer", "Says what changed, and why"], ["Forecaster", "Projects with honest error bars"]],
    lines: ["Sign-ups up 12%. Chart attached.", "Is that a spike or a typo?", "Reconciling three spreadsheets.", "The numbers are resting. So am I.", "Two columns, one name. Untangling."],
  },
  {
    id: "patch", name: "Patch", role: "Engineering agent", word: "FIXING", shape: "tent", size: 1.02, c: "#ec6a55", d: "#ad3925",
    blurb: "Fixes bugs, reviews pull requests and writes the tests nobody wanted to, then leaves the code tidier.",
    does: ["Bug fixes", "Code review", "Tests"],
    runs: [{ t: "Fix the checkout rounding bug", s: "done", at: "09:55" }, { t: "Review pull request 482", s: "run", at: "now" }, { t: "Dependency upgrades", s: "queue", at: "Thu" }],
    subs: [["Triage", "Reproduces and ranks every bug"], ["Reviewer", "Reads each diff line by line"], ["Tester", "Writes the test before the fix"]],
    lines: ["Bug fixed, test added, PR open.", "Works on my machine. Hmm.", "Tightening bolt three of five.", "Waiting on CI. Leaning on my wrench.", "A spring popped out. Reading the logs."],
  },
  {
    id: "relay", name: "Relay", role: "Support agent", word: "SUPPORT", shape: "cloud", size: 1, c: "#72cfa3", d: "#1d7850",
    blurb: "Answers your customers kindly, at any hour and in any language, and hands the tricky ones to a person.",
    does: ["24/7 replies", "Warm hand-offs", "Every language"],
    runs: [{ t: "Reply to 38 overnight tickets", s: "done", at: "06:10" }, { t: "Live chat with Client 2", s: "run", at: "now" }, { t: "Follow up on open refunds", s: "queue", at: "14:00" }],
    subs: [["Greeter", "Says hello and finds the problem"], ["Resolver", "Fixes it from your help docs"], ["Handoff", "Passes it to a person, with notes"]],
    lines: ["Customer happy. Ticket closed.", "Refund or replacement? Checking the policy.", "On a call with Client 2.", "Quiet hour. Headset on standby.", "Call dropped. Ringing them back."],
  },
]

/** Holds on each agent: progress t becomes an eased position that dwells near whole numbers. */
function detent(t: number) {
  const n = Math.floor(t)
  const f = t - n
  const e = f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2
  return n + e
}

/** The lineup is a ring: the shortest signed distance from the centre position x to slot i. */
function ringDistance(i: number, x: number, n: number) {
  return ((((i - x + n / 2) % n) + n) % n) - n / 2
}

function nextIndex(i: number, n: number, step: number) {
  return (((i + step) % n) + n) % n
}

/** Sculpts a body: a point on the unit sphere becomes a point on the agent's shape (feet-down, front = +z). */
function sculpt(shape: Shape, x: number, y: number, z: number): [number, number, number] {
  if (shape === "dome") {
    const k = y > 0 ? 1 - 0.2 * y * y : 1 + 0.05 * -y
    x *= k
    z *= k * 0.9
    y *= y > 0 ? 1.08 : 0.92
  } else if (shape === "drop") {
    if (y > 0) {
      const k = Math.max(0.03, 1 - 0.92 * Math.pow(y, 1.3))
      x *= k
      z *= k
      y *= 1.5
    }
    z *= 0.88
  } else if (shape === "loaf") {
    const r2 = Math.hypot(x, z)
    const r3 = Math.pow(Math.pow(Math.abs(x), 3) + Math.pow(Math.abs(z), 3), 1 / 3)
    const s = r2 > 1e-6 ? r2 / r3 : 1
    x *= s * 0.94
    z *= s * 0.8
    y *= y > 0 ? 1.6 : 1
  } else if (shape === "block") {
    const p = Math.pow(Math.pow(Math.abs(x), 5) + Math.pow(Math.abs(y), 5) + Math.pow(Math.abs(z), 5), 1 / 5)
    x /= p
    y /= p
    z = (z / p) * 0.78
    y *= 1.02
  } else if (shape === "tent") {
    const t = (y + 1) / 2
    const k = Math.max(0.06, 1.1 - 0.95 * Math.pow(t, 1.12))
    x *= k
    z *= k * 0.82
    y *= 1.24
  } else {
    const ph = Math.atan2(z, x)
    const w = Math.sqrt(Math.max(0, 1 - y * y))
    const r = 1 + 0.085 * Math.cos(6 * ph) * w + 0.06 * Math.cos(Math.PI * 2.4 * y)
    x *= r
    y *= r * 0.94
    z *= r * 0.86
  }
  const base = -0.8
  if (y < base) y = base + (y - base) * 0.22
  return [x, y, z]
}

/** Per-state targets the animator eases towards (arms in radians, sprout pose, face decals). */
const POSE: Record<string, { armL: number; armR: number; tilt: number; sprout: string; eyes: string; mouth: string }> = {
  idle: { armL: 0.35, armR: -0.35, tilt: 0, sprout: "tall", eyes: "open", mouth: "smile" },
  delighted: { armL: 2.5, armR: -2.5, tilt: 0, sprout: "tall", eyes: "happy", mouth: "open" },
  pondering: { armL: 0.3, armR: -2.15, tilt: 0.16, sprout: "curl", eyes: "look", mouth: "flat" },
  onit: { armL: 0.9, armR: -1.2, tilt: 0, sprout: "glow", eyes: "focus", mouth: "grin" },
  recharging: { armL: 0.12, armR: -0.12, tilt: -0.08, sprout: "droop", eyes: "closed", mouth: "o" },
  snagged: { armL: 1.4, armR: -1.4, tilt: 0, sprout: "knot", eyes: "spiral", mouth: "wobble" },
}
// #endregion

/* ---------------------------------------------------------------- the 3D crew */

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

function canvasTex(size: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true, hi = true) {
  const c = document.createElement("canvas")
  c.width = c.height = hi ? size * 2 : size
  const g = c.getContext("2d") as CanvasRenderingContext2D
  if (hi) g.scale(2, 2)
  draw(g)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** A tiling normal map of short fleece fibres. */
function fuzzNormal() {
  const S = 256
  const h = new Float32Array(S * S)
  const r = rng(7)
  for (let i = 0; i < 9000; i++) {
    let x = r() * S
    let y = r() * S
    const a = r() * Math.PI * 2
    const len = 2 + r() * 5
    const v = (r() - 0.35) * 0.9
    for (let s = 0; s < len; s++) {
      const ix = ((Math.round(x) % S) + S) % S
      const iy = ((Math.round(y) % S) + S) % S
      h[iy * S + ix] += v
      x += Math.cos(a)
      y += Math.sin(a)
    }
  }
  const tex = canvasTex(
    S,
    (g) => {
      const img = g.createImageData(S, S)
      const at = (x: number, y: number) => h[((y + S) % S) * S + ((x + S) % S)]
      for (let y = 0; y < S; y++)
        for (let x = 0; x < S; x++) {
          const dx = (at(x + 1, y) - at(x - 1, y)) * 0.9
          const dy = (at(x, y + 1) - at(x, y - 1)) * 0.9
          const l = Math.hypot(dx, dy, 1)
          const o = (y * S + x) * 4
          img.data[o] = (-dx / l) * 127 + 128
          img.data[o + 1] = (-dy / l) * 127 + 128
          img.data[o + 2] = (1 / l) * 127 + 128
          img.data[o + 3] = 255
        }
      g.putImageData(img, 0, 0)
    },
    false,
    false,
  )
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(4, 3)
  return tex
}

type Kit = {
  fuzz: THREE.Texture
  eyes: Record<string, THREE.Texture>
  mouths: Record<string, THREE.Texture>
  cheek: THREE.Texture
  blob: THREE.Texture
  marks: Record<string, THREE.Texture>
}

function makeKit(): Kit {
  const ink = "#16121a"
  const eye = (kind: string) =>
    canvasTex(128, (g) => {
      g.lineCap = "round"
      g.lineJoin = "round"
      g.strokeStyle = ink
      g.fillStyle = ink
      if (kind === "open" || kind === "look" || kind === "focus") {
        const oy = kind === "look" ? -14 : 0
        g.beginPath()
        g.ellipse(64, 70 + oy, 30, 34, 0, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = "#fff"
        g.beginPath()
        g.arc(76, 56 + oy, 9, 0, Math.PI * 2)
        g.fill()
        g.beginPath()
        g.arc(56, 84 + oy, 4, 0, Math.PI * 2)
        g.fill()
        if (kind === "focus") {
          g.lineWidth = 11
          g.beginPath()
          g.moveTo(26, 22)
          g.lineTo(100, 34)
          g.stroke()
        }
      } else if (kind === "happy") {
        g.lineWidth = 13
        g.beginPath()
        g.arc(64, 82, 30, Math.PI * 1.1, Math.PI * 1.9)
        g.stroke()
      } else if (kind === "closed") {
        g.lineWidth = 12
        g.beginPath()
        g.arc(64, 50, 30, Math.PI * 0.15, Math.PI * 0.85)
        g.stroke()
      } else {
        g.lineWidth = 7
        g.beginPath()
        for (let a = 0; a < Math.PI * 6; a += 0.1) {
          const rr = 3 + a * 2.6
          const x = 64 + Math.cos(a) * rr
          const y = 64 + Math.sin(a) * rr
          if (a === 0) g.moveTo(x, y)
          else g.lineTo(x, y)
        }
        g.stroke()
      }
    })
  const mouth = (kind: string) =>
    canvasTex(128, (g) => {
      g.lineCap = "round"
      g.lineJoin = "round"
      g.strokeStyle = ink
      g.lineWidth = 10
      if (kind === "smile") {
        g.beginPath()
        g.arc(64, 44, 34, Math.PI * 0.2, Math.PI * 0.8)
        g.stroke()
      } else if (kind === "grin") {
        g.beginPath()
        g.arc(64, 40, 38, Math.PI * 0.15, Math.PI * 0.85)
        g.stroke()
        g.beginPath()
        g.moveTo(30, 52)
        g.lineTo(98, 52)
        g.stroke()
      } else if (kind === "open" || kind === "o") {
        g.fillStyle = "#3a0d14"
        g.beginPath()
        if (kind === "open") {
          g.moveTo(22, 40)
          g.quadraticCurveTo(64, 44, 106, 40)
          g.quadraticCurveTo(100, 112, 64, 112)
          g.quadraticCurveTo(28, 112, 22, 40)
        } else g.ellipse(64, 72, 16, 20, 0, 0, Math.PI * 2)
        g.fill()
        g.fillStyle = "#ef6f7d"
        g.beginPath()
        if (kind === "open") g.ellipse(64, 96, 24, 13, 0, 0, Math.PI * 2)
        else g.ellipse(64, 82, 9, 7, 0, 0, Math.PI * 2)
        g.fill()
      } else if (kind === "flat") {
        g.beginPath()
        g.moveTo(40, 66)
        g.quadraticCurveTo(64, 60, 88, 68)
        g.stroke()
      } else {
        g.beginPath()
        g.moveTo(24, 70)
        for (let i = 0; i <= 8; i++) g.lineTo(24 + i * 10, 64 + (i % 2 ? -8 : 8))
        g.stroke()
      }
    })
  const mark = (kind: string) =>
    canvasTex(128, (g) => {
      g.lineCap = "round"
      g.lineJoin = "round"
      if (kind === "sparkle") {
        g.fillStyle = "#ffd23e"
        g.beginPath()
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 - Math.PI / 2
          const rr = i % 2 ? 14 : 56
          g.lineTo(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr)
        }
        g.fill()
      } else if (kind === "bubble") {
        g.fillStyle = "#fbf8f1"
        g.strokeStyle = "#cfc8bb"
        g.lineWidth = 5
        g.beginPath()
        g.ellipse(64, 54, 56, 40, 0, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.beginPath()
        g.arc(30, 104, 9, 0, Math.PI * 2)
        g.fill()
        g.stroke()
        g.fillStyle = "#4b4650"
        for (const x of [40, 64, 88]) {
          g.beginPath()
          g.arc(x, 54, 7, 0, Math.PI * 2)
          g.fill()
        }
      } else if (kind === "z") {
        g.strokeStyle = "#4aa3f2"
        g.lineWidth = 16
        g.beginPath()
        g.moveTo(30, 34)
        g.lineTo(96, 34)
        g.lineTo(30, 96)
        g.lineTo(98, 96)
        g.stroke()
      } else if (kind === "drop") {
        g.fillStyle = "#9fd4ff"
        g.beginPath()
        g.moveTo(64, 10)
        g.bezierCurveTo(96, 60, 100, 112, 64, 114)
        g.bezierCurveTo(28, 112, 32, 60, 64, 10)
        g.fill()
      } else {
        g.strokeStyle = "#c9f45a"
        g.lineWidth = 14
        for (const [x1, y1, x2, y2] of [[22, 70, 40, 52], [64, 46, 64, 16], [106, 70, 88, 52]]) {
          g.beginPath()
          g.moveTo(x1, y1)
          g.lineTo(x2, y2)
          g.stroke()
        }
      }
    })
  return {
    fuzz: fuzzNormal(),
    eyes: { open: eye("open"), look: eye("look"), focus: eye("focus"), happy: eye("happy"), closed: eye("closed"), spiral: eye("spiral") },
    mouths: { smile: mouth("smile"), grin: mouth("grin"), open: mouth("open"), o: mouth("o"), flat: mouth("flat"), wobble: mouth("wobble") },
    cheek: canvasTex(64, (g) => {
      const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30)
      gr.addColorStop(0, "rgba(255,128,140,.9)")
      gr.addColorStop(1, "rgba(255,128,140,0)")
      g.fillStyle = gr
      g.fillRect(0, 0, 64, 64)
    }),
    blob: canvasTex(128, (g) => {
      const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62)
      gr.addColorStop(0, "rgba(0,0,0,.9)")
      gr.addColorStop(0.45, "rgba(0,0,0,.45)")
      gr.addColorStop(1, "rgba(0,0,0,0)")
      g.fillStyle = gr
      g.fillRect(0, 0, 128, 128)
    }),
    marks: { sparkle: mark("sparkle"), bubble: mark("bubble"), z: mark("z"), drop: mark("drop"), work: mark("work") },
  }
}

type Fleece = THREE.MeshPhysicalMaterial

function fleece(kit: Kit, color: string | THREE.Color, rough = 1): Fleece {
  const c = new THREE.Color(color)
  const m = new THREE.MeshPhysicalMaterial({
    color: c,
    roughness: rough,
    sheen: 1,
    sheenRoughness: 0.42,
    sheenColor: c.clone().lerp(new THREE.Color("#ffffff"), 0.4),
    normalMap: kit.fuzz,
    normalScale: new THREE.Vector2(0.38, 0.38),
  })
  m.userData.base = c.clone()
  return m
}

type Built = {
  root: THREE.Group
  body: THREE.Group
  mats: Fleece[]
  armL: THREE.Group
  armR: THREE.Group
  eyeL: THREE.Mesh
  eyeR: THREE.Mesh
  mouth: THREE.Mesh
  stem: THREE.Mesh
  stemBase: THREE.Vector3
  leaves: THREE.Group
  leafMat: Fleece
  marks: THREE.Sprite[]
  hits: THREE.Object3D[]
  h: number
  topY: number
  glow?: THREE.PointLight
  pose: { armL: number; armR: number; tilt: number; droop: number; curl: number; knot: number; glow: number }
  state: string
  blink: number
  seed: number
  sproutBuilt: boolean
}

function surface(shape: Shape, dir: THREE.Vector3, scale: number, lift: number) {
  const d = dir.clone().normalize()
  const [x, y, z] = sculpt(shape, d.x, d.y, d.z)
  const e = 0.01
  const a = sculpt(shape, d.x + e, d.y, d.z)
  const b = sculpt(shape, d.x, d.y + e, d.z)
  const p = new THREE.Vector3(x, y, z)
  const tx = new THREE.Vector3(a[0] - x, a[1] - y, a[2] - z)
  const ty = new THREE.Vector3(b[0] - x, b[1] - y, b[2] - z)
  const n = new THREE.Vector3().crossVectors(tx, ty).normalize()
  if (n.dot(d) < 0) n.negate()
  return { p: p.multiplyScalar(scale).add(new THREE.Vector3(0, lift, 0)), n }
}

function decal(tex: THREE.Texture, w: number, at: { p: THREE.Vector3; n: THREE.Vector3 }, out = 0.006) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, w),
    new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  )
  m.position.copy(at.p).addScaledVector(at.n, out)
  m.lookAt(m.position.clone().add(at.n))
  m.userData.q = m.quaternion.clone()
  m.renderOrder = 2
  return m
}

function buildAgent(kit: Kit, a: Agent, index: number): Built {
  const R = 0.62 * a.size
  const legH = 0.13 * a.size
  const root = new THREE.Group()
  const body = new THREE.Group()
  root.add(body)
  const mats: Fleece[] = []
  const main = fleece(kit, a.c)
  mats.push(main)

  /* body: a sphere sculpted into the agent's silhouette; the seam sits at the back */
  const g = new THREE.SphereGeometry(1, 112, 80, -Math.PI / 2)
  const pos = g.attributes.position as THREE.BufferAttribute
  let minY = Infinity
  let maxY = -Infinity
  for (let i = 0; i < pos.count; i++) {
    const [x, y, z] = sculpt(a.shape, pos.getX(i), pos.getY(i), pos.getZ(i))
    pos.setXYZ(i, x, y, z)
    minY = Math.min(minY, y)
    maxY = Math.max(maxY, y)
  }
  g.computeVertexNormals()
  const lift = legH - minY * R
  const bodyMesh = new THREE.Mesh(g, main)
  bodyMesh.scale.setScalar(R)
  bodyMesh.position.y = lift
  body.add(bodyMesh)
  const topY = lift + maxY * R
  const fy = a.shape === "loaf" ? 0.42 : a.shape === "drop" ? 0.05 : a.shape === "tent" ? 0 : 0.18

  /* stitched front seam */
  const stitchMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(a.c).lerp(new THREE.Color("#fff6e4"), 0.55), roughness: 0.9 })
  const dash = new THREE.CapsuleGeometry(0.0065, 0.028, 3, 6)
  const n = 64
  const stitches = new THREE.InstancedMesh(dash, stitchMat, n)
  const q = new THREE.Quaternion()
  const mtx = new THREE.Matrix4()
  const ring = (t: number) => new THREE.Vector3(Math.sin(t) * 0.95, Math.cos(t) * 0.95 - 0.05, 0.42)
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2
    const s0 = surface(a.shape, ring(t), R, lift)
    const s1 = surface(a.shape, ring(t + 0.02), R, lift)
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), s1.p.clone().sub(s0.p).normalize())
    mtx.compose(s0.p.clone().addScaledVector(s0.n, 0.0015), q, new THREE.Vector3(1, 1, 1))
    stitches.setMatrixAt(i, mtx)
  }
  body.add(stitches)

  /* embroidered face */
  const ew = 0.2 * a.size
  const eyeL = decal(kit.eyes.open, ew, surface(a.shape, new THREE.Vector3(-0.34, fy, 1), R, lift))
  const eyeR = decal(kit.eyes.open, ew, surface(a.shape, new THREE.Vector3(0.34, fy, 1), R, lift))
  const mouth = decal(kit.mouths.smile, 0.17 * a.size, surface(a.shape, new THREE.Vector3(0, fy - 0.24, 1), R, lift))
  const ckL = decal(kit.cheek, 0.15 * a.size, surface(a.shape, new THREE.Vector3(-0.56, fy - 0.17, 1), R, lift), 0.004)
  const ckR = decal(kit.cheek, 0.15 * a.size, surface(a.shape, new THREE.Vector3(0.56, fy - 0.17, 1), R, lift), 0.004)
  body.add(eyeL, eyeR, mouth, ckL, ckR)

  /* arms + legs */
  const limb = new THREE.CapsuleGeometry(0.085 * a.size, 0.2 * a.size, 6, 14)
  const mkArm = (side: number) => {
    const sh = surface(a.shape, new THREE.Vector3(side, fy - 0.55, 0.32), R, lift)
    const grp = new THREE.Group()
    grp.position.copy(sh.p).addScaledVector(sh.n, -0.05)
    const arm = new THREE.Mesh(limb, main)
    arm.position.y = -0.13 * a.size
    grp.add(arm)
    const hand = new THREE.Group()
    hand.position.y = -0.27 * a.size
    grp.add(hand)
    grp.userData.hand = hand
    body.add(grp)
    return grp
  }
  const armL = mkArm(-1)
  const armR = mkArm(1)
  const legG = new THREE.CapsuleGeometry(0.1 * a.size, 0.08 * a.size, 6, 14)
  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(legG, main)
    leg.position.set(side * 0.27 * R, 0.1 * a.size, 0.06)
    leg.scale.set(1, 1, 1.15)
    root.add(leg)
  }

  /* felt sprout */
  const leafMat = fleece(kit, "#6cbf33")
  mats.push(leafMat)
  const stem = new THREE.Mesh(new THREE.BufferGeometry(), leafMat)
  const stemBase = new THREE.Vector3(0, topY - 0.02, 0)
  stem.position.copy(stemBase)
  body.add(stem)
  const leafShape = new THREE.Shape()
  leafShape.moveTo(0, 0)
  leafShape.quadraticCurveTo(0.09, 0.07, 0.2, 0.02)
  leafShape.quadraticCurveTo(0.11, -0.07, 0, 0)
  const leafG = new THREE.ExtrudeGeometry(leafShape, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 16 })
  leafG.translate(0, 0, -0.01)
  const leaves = new THREE.Group()
  for (const side of [-1, 1]) {
    const lf = new THREE.Mesh(leafG, leafMat)
    lf.scale.set(side * a.size, a.size, a.size)
    lf.rotation.z = side * 0.45
    lf.userData.side = side
    leaves.add(lf)
  }
  body.add(leaves)

  /* props */
  const metal = new THREE.MeshStandardMaterial({ color: "#c9a046", metalness: 0.7, roughness: 0.35 })
  const dark = new THREE.MeshStandardMaterial({ color: "#2b2530", roughness: 0.5 })
  const paper = new THREE.MeshStandardMaterial({ color: "#f3ead7", roughness: 0.9 })
  const wood = fleece(kit, "#8a5a33")
  mats.push(wood)
  const handR = armR.userData.hand as THREE.Group
  const handL = armL.userData.hand as THREE.Group
  let glow: THREE.PointLight | undefined
  if (a.id === "scout") {
    const scope = new THREE.Group()
    const segs: [number, number, number][] = [[0.05, 0.12, 0], [0.042, 0.1, 0.1], [0.034, 0.09, 0.19]]
    for (const [r, l, y] of segs) {
      const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 20), y ? metal : wood)
      c.position.y = y
      scope.add(c)
    }
    scope.rotation.z = 1.2
    scope.position.set(0.04, -0.02, 0.06)
    handR.add(scope)
  } else if (a.id === "scribe") {
    const at = surface(a.shape, new THREE.Vector3(0, fy, 1), R, lift)
    const glasses = new THREE.Group()
    for (const side of [-1, 1]) {
      const rg = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.011, 8, 32), dark)
      rg.position.x = side * 0.105
      glasses.add(rg)
    }
    const bridge = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), dark)
    bridge.rotation.z = Math.PI / 2
    glasses.add(bridge)
    glasses.position.copy(at.p).addScaledVector(at.n, 0.03)
    glasses.lookAt(glasses.position.clone().add(at.n))
    body.add(glasses)
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.26, 0.04), paper)
    book.position.set(0.02, -0.05, 0.08)
    book.rotation.set(0.2, 0, 0.2)
    handL.add(book)
  } else if (a.id === "keeper") {
    const lantern = new THREE.Group()
    const cage = new THREE.Group()
    for (let k = 0; k < 4; k++) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6), dark)
      const ang = (k / 4) * Math.PI * 2 + Math.PI / 4
      bar.position.set(Math.cos(ang) * 0.068, 0, Math.sin(ang) * 0.068)
      cage.add(bar)
    }
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.14, 16), new THREE.MeshStandardMaterial({ color: "#ffe3a3", emissive: "#ffb43c", emissiveIntensity: 1.8, roughness: 0.3 }))
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.06, 6), wood)
    cap.position.y = 0.11
    const baseM = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 6), wood)
    baseM.position.y = -0.09
    lantern.add(cage, core, cap, baseM)
    glow = new THREE.PointLight("#ffb347", 1.4, 1.6, 2)
    lantern.add(glow)
    lantern.position.set(0, -0.1, 0.05)
    handR.add(lantern)
  } else if (a.id === "tally") {
    const board = new THREE.Group()
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.32, 0.025), wood)
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.25, 0.01), paper)
    sheet.position.z = 0.017
    board.add(back, sheet)
    const barMat = new THREE.MeshStandardMaterial({ color: "#2fa36b", roughness: 0.7 })
    ;[0.05, 0.09, 0.14].forEach((bh, i) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, bh, 0.012), barMat)
      bar.position.set(-0.06 + i * 0.06, -0.09 + bh / 2, 0.027)
      board.add(bar)
    })
    board.position.set(-0.04, -0.06, 0.12)
    board.rotation.set(-0.15, 0.3, 0)
    handR.add(board)
  } else if (a.id === "patch") {
    const steel = new THREE.MeshStandardMaterial({ color: "#b9bcc4", metalness: 0.8, roughness: 0.3 })
    const wrench = new THREE.Group()
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.3, 0.025), steel)
    const head = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.022, 8, 20, Math.PI * 1.5), steel)
    head.position.y = 0.17
    head.rotation.z = -Math.PI * 0.25
    wrench.add(shaft, head)
    wrench.position.set(0, 0.05, 0.05)
    wrench.rotation.z = -0.4
    handR.add(wrench)
    const bs = surface(a.shape, new THREE.Vector3(1, -0.55, 0), R, lift)
    const bf = surface(a.shape, new THREE.Vector3(0, -0.55, 1), R, lift)
    const belt = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 10, 64), wood)
    belt.scale.set(Math.abs(bs.p.x) * 1.02, Math.abs(bf.p.z) * 1.04, 1)
    belt.rotation.x = Math.PI / 2
    belt.position.y = bs.p.y
    body.add(belt)
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.02), metal)
    buckle.position.set(0, bs.p.y, Math.abs(bf.p.z) * 1.05 + 0.02)
    body.add(buckle)
  } else if (a.id === "relay") {
    const side = surface(a.shape, new THREE.Vector3(1, 0.25, 0), R, lift)
    const w = Math.abs(side.p.x) + 0.04
    const band = new THREE.Mesh(new THREE.TorusGeometry(1, 0.03, 10, 48, Math.PI), dark)
    band.scale.set(w, (topY - side.p.y) * 1.02, 1)
    band.position.y = side.p.y
    body.add(band)
    for (const s of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.07, 24), dark)
      cup.rotation.z = Math.PI / 2
      cup.position.set(s * w, side.p.y, 0)
      body.add(cup)
    }
    const tipAt = new THREE.Vector3(w * 0.35, side.p.y - 0.3, R * 0.85)
    const mic = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(w, side.p.y, 0), new THREE.Vector3(w * 0.9, side.p.y - 0.25, 0.35), tipAt), 16, 0.012, 6),
      dark,
    )
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 10), dark)
    tip.position.copy(tipAt)
    body.add(mic, tip)
  }

  /* floating marks */
  const marks: THREE.Sprite[] = []
  for (const k of ["sparkle", "sparkle", "bubble", "z", "drop", "work"]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: kit.marks[k], transparent: true, depthWrite: false, opacity: 0 }))
    sp.userData.kind = k
    sp.scale.setScalar(k === "bubble" ? 0.3 : 0.16)
    sp.renderOrder = 3
    sp.visible = false
    body.add(sp)
    marks.push(sp)
  }

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true
  })
  for (const d of [eyeL, eyeR, mouth, ckL, ckR]) d.castShadow = false

  /* contact shadow, darkest where the feet touch */
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: kit.blob, transparent: true, depthWrite: false, opacity: 0.75 }))
  blob.rotation.x = -Math.PI / 2
  blob.position.set(0.05, 0.004, 0.03)
  blob.scale.set(R * 2.2, R * 1.4, 1)
  blob.userData.blob = true
  root.add(blob)

  return {
    root, body, mats, armL, armR, eyeL, eyeR, mouth, stem, stemBase, leaves, leafMat, marks, hits: [bodyMesh], h: topY + 0.3, topY, glow,
    pose: { armL: 0.35, armR: -0.35, tilt: 0, droop: 0, curl: 0, knot: 0, glow: 0 },
    state: "idle", blink: 2 + index, seed: index * 1.7, sproutBuilt: false,
  }
}

function setDecal(m: THREE.Mesh, tex: THREE.Texture) {
  const mat = m.material as THREE.MeshStandardMaterial
  if (mat.map !== tex) {
    mat.map = tex
    mat.needsUpdate = true
  }
}

/** Rebuilds the sprout stem for the eased droop / curl / knot amounts and seats the leaves at its tip. */
function shapeSprout(b: Built, s: number) {
  const { droop, curl, knot } = b.pose
  const pts: THREE.Vector3[] = []
  const N = 14
  for (let i = 0; i <= N; i++) {
    const t = i / N
    let x = Math.sin(t * Math.PI * 0.9) * 0.1 * s * curl
    let y = t * 0.16 * s + curl * Math.sin(t * Math.PI) * 0.05 * s
    let z = 0
    x += droop * t * t * 0.17 * s
    y -= droop * t * t * 0.1 * s
    if (knot > 0) {
      const ang = t * Math.PI * 2.2
      x += knot * Math.sin(ang) * 0.05 * s * Math.sin(t * Math.PI)
      z += knot * (1 - Math.cos(ang)) * 0.04 * s * Math.sin(t * Math.PI)
    }
    pts.push(new THREE.Vector3(x, y, z))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  b.stem.geometry.dispose()
  b.stem.geometry = new THREE.TubeGeometry(curve, 24, 0.022 * s, 8)
  b.leaves.position.copy(pts[N]).add(b.stemBase)
  const tan = curve.getTangent(1)
  b.leaves.rotation.set(0, 0, -Math.atan2(tan.x, tan.y))
  b.leaves.children.forEach((lf) => {
    lf.rotation.z = (lf.userData.side as number) * (0.45 - droop * 1.1) + curl * 0.3
  })
}

function setState(b: Built, kit: Kit, st: string) {
  b.state = st
  const p = POSE[st] || POSE.idle
  setDecal(b.eyeL, kit.eyes[p.eyes])
  setDecal(b.eyeR, kit.eyes[p.eyes])
  setDecal(b.mouth, kit.mouths[p.mouth])
  for (const e of [b.eyeL, b.eyeR]) e.quaternion.copy(e.userData.q as THREE.Quaternion)
}

const tmpC = new THREE.Color()
const haze = new THREE.Color("#d6d2c8")
const white = new THREE.Color("#ffffff")

/** Eases one agent towards its state and plays that state's motion. */
function animate(b: Built, a: Agent, t: number, dt: number, dim: number, still: boolean, look: THREE.Vector2) {
  const p = POSE[b.state] || POSE.idle
  const k = still ? 1 : 1 - Math.pow(0.002, dt)
  const sp = p.sprout
  const tg = { armL: p.armL, armR: p.armR, tilt: p.tilt, droop: sp === "droop" ? 1 : 0, curl: sp === "curl" ? 1 : 0, knot: sp === "knot" ? 1 : 0, glow: sp === "glow" ? 1 : 0 }
  let changed = false
  for (const key of Object.keys(tg) as (keyof typeof tg)[]) {
    const nv = b.pose[key] + (tg[key] - b.pose[key]) * k
    if (Math.abs(nv - b.pose[key]) > 1e-4 && (key === "droop" || key === "curl" || key === "knot")) changed = true
    b.pose[key] = nv
  }
  if (changed || !b.sproutBuilt) {
    shapeSprout(b, a.size)
    b.sproutBuilt = true
  }
  const T = still ? 0 : t + b.seed
  let bob = Math.sin(T * 2.1) * 0.012
  let sq = 1 + Math.sin(T * 2.1 + 1) * 0.012
  let wobble = 0
  let armWave = 0
  if (b.state === "delighted") {
    const hop = Math.max(0, Math.sin(T * 6))
    bob = hop * 0.14
    sq = hop > 0.05 ? 1 + 0.05 * hop : 0.95
    armWave = Math.sin(T * 12) * 0.25
  } else if (b.state === "onit") {
    bob = Math.abs(Math.sin(T * 7)) * 0.03
    armWave = Math.sin(T * 14) * 0.35
  } else if (b.state === "recharging") {
    bob = 0
    sq = 0.94 + Math.sin(T * 1.2) * 0.02
  } else if (b.state === "snagged") {
    wobble = Math.sin(T * 9) * 0.09
  } else if (b.state === "pondering") {
    bob = Math.sin(T * 1.6) * 0.01
  }
  if (still) {
    bob = 0
    sq = 1
    wobble = 0
    armWave = 0
  }
  b.body.position.y = bob
  b.body.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq))
  b.body.rotation.z = b.pose.tilt + wobble
  b.body.rotation.y = look.x * 0.45
  b.body.rotation.x = -look.y * 0.18
  b.armL.rotation.z = -b.pose.armL - (b.state === "delighted" ? armWave : 0)
  b.armR.rotation.z = -b.pose.armR + armWave * (b.state === "onit" ? 0.6 : 1)
  /* blink */
  b.blink -= dt
  let ey = 1
  if (!still && (b.state === "idle" || b.state === "onit" || b.state === "pondering")) {
    if (b.blink < 0) b.blink = 2.5 + Math.random() * 3
    if (b.blink < 0.14) ey = Math.max(0.08, Math.abs(b.blink - 0.07) / 0.07)
  }
  b.eyeL.scale.y = b.eyeR.scale.y = ey
  if (b.state === "snagged" && !still) {
    b.eyeL.rotateZ(dt * 4)
    b.eyeR.rotateZ(-dt * 4)
  }
  /* sprout glow + lantern */
  const gl = b.pose.glow * (0.6 + Math.sin(T * 5) * 0.4)
  b.leafMat.emissive.set("#9dff2e").multiplyScalar(gl * 0.5)
  if (b.glow) b.glow.intensity = (b.state === "recharging" ? 0.4 : 1.4) * (1 - dim * 0.8)
  /* floating marks */
  const top = b.topY + 0.18 * a.size
  b.marks.forEach((m, i) => {
    const kind = m.userData.kind as string
    const want =
      (kind === "sparkle" && b.state === "delighted") ||
      (kind === "bubble" && b.state === "pondering") ||
      (kind === "z" && b.state === "recharging") ||
      (kind === "drop" && b.state === "snagged") ||
      (kind === "work" && b.state === "onit")
    const mat = m.material as THREE.SpriteMaterial
    const base = (m.userData.o as number) || 0
    const o = base + ((want ? 1 - dim * 0.7 : 0) - base) * k
    m.userData.o = o
    mat.opacity = o
    m.visible = o > 0.01
    if (!m.visible) return
    if (kind === "sparkle") m.position.set((i ? 1 : -1) * 0.4 * a.size, top - 0.12 + Math.sin(T * 4 + i) * 0.04, 0.2)
    else if (kind === "bubble") m.position.set(0.38 * a.size, top + 0.12 + Math.sin(T * 2) * 0.02, 0.1)
    else if (kind === "z") {
      const f = (T * 0.5) % 1
      m.position.set(0.25 + f * 0.2, top + f * 0.3, 0.1)
      mat.opacity = o * (1 - f)
    } else if (kind === "drop") m.position.set(0.32 * a.size, top - 0.28 + Math.sin(T * 3) * 0.02, 0.32)
    else m.position.set(0, top + 0.1, 0)
  })
  /* the ones not in front sink into the dark */
  for (const m of b.mats) {
    tmpC.copy(m.userData.base as THREE.Color).lerp(haze, dim * 0.42)
    m.color.copy(tmpC)
    m.sheenColor.copy(tmpC).lerp(white, 0.4)
    m.envMapIntensity = 1 - dim * 0.3
  }
}


type Engine = {
  setBoard: (i: number) => void
  setFace: (i: number) => void
  dispose: () => void
}

type EngineOpts = {
  canvas: HTMLCanvasElement
  stage: HTMLElement
  runway: HTMLElement
  still: boolean
  /** Where the front agent stands, in stage pixels: the lineup frame or the board's hero hole. */
  frame: (board: boolean) => DOMRect | null
  /** The five expression buttons' art boxes, while a board is open. */
  rects: () => DOMRect[]
  onCenter: (i: number) => void
  onPick: (i: number, isCenter: boolean) => void
  onDragEnd: (pos: number) => void
}

function disposeTree(s: THREE.Object3D) {
  s.traverse((x) => {
    const m = x as THREE.Mesh
    if (m.geometry) m.geometry.dispose()
    const mat = m.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(mat)) mat.forEach((q) => q.dispose())
    else if (mat) mat.dispose()
  })
}

function disposeKit(kit: Kit) {
  Object.values(kit.eyes)
    .concat(Object.values(kit.mouths), Object.values(kit.marks), [kit.fuzz, kit.cheek, kit.blob])
    .forEach((x) => x.dispose())
}

/** A soft daylight studio: one warm key with soft shadows, a sky/floor fill and a room for reflections. */
function studio(renderer: THREE.WebGLRenderer, shadows: boolean) {
  const pmrem = new THREE.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  const scene = new THREE.Scene()
  scene.environment = env
  scene.environmentIntensity = 0.75
  const key = new THREE.DirectionalLight("#fff6ea", 2.1)
  key.position.set(-3.2, 6, 5)
  if (shadows) {
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    const c = key.shadow.camera
    c.left = -6
    c.right = 6
    c.top = 6
    c.bottom = -6
    key.shadow.radius = 7
    key.shadow.bias = -0.0004
  }
  scene.add(key, new THREE.HemisphereLight("#ffffff", "#e6dfd0", 1.05))
  return { scene, pmrem, env }
}

function makeRenderer(canvas: HTMLCanvasElement, shadows: boolean) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = shadows
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.setClearColor(0x000000, 0)
  return renderer
}

const FOV = 28
const TAN = Math.tan((FOV * Math.PI) / 360)

/** Points a camera at a stand-in of height h so it fills `fill` of the box and stands on the box's floor. */
function frameCamera(cam: THREE.PerspectiveCamera, W: number, H: number, box: { x: number; y: number; w: number; h: number }, h: number, z: number, fillWanted: number, rowW = 0) {
  const fill = Math.min(fillWanted, (box.w * 0.6) / Math.max(1, box.h))
  const pxH = Math.max(40, box.h * fill)
  void pxH
  const d1 = (h * H) / pxH / (2 * TAN)
  const d2 = (h * 0.85 * H) / Math.max(40, box.w * 0.9) / (2 * TAN)
  const d3 = (rowW * H) / Math.max(40, W) / (2 * TAN)
  const d = Math.max(d1, d2, d3)
  cam.position.set(0, h * 0.5 + d * 0.1, z + d)
  cam.lookAt(0, h * 0.5, z)
  const px = H / (2 * TAN * d)
  const cx = box.x + box.w / 2
  const cy = box.y + box.h - h * 0.5 * px - Math.min(box.h * 0.06, 40)
  cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H)
  cam.updateProjectionMatrix()
}

function createEngine(o: EngineOpts): Engine {
  const N = AGENTS.length
  const renderer = makeRenderer(o.canvas, true)
  const kit = makeKit()
  const { scene, pmrem, env } = studio(renderer, true)
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.13 })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat)
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const RAD = 2.7
  const SP = 1.62
  const HREF = 1.55
  const crew = AGENTS.map((a, i) => {
    const b = buildAgent(kit, a, i)
    scene.add(b.root)
    return b
  })

  /* the expression row: five copies of the open agent, each drawn into its own button */
  const miniStudio = studio(renderer, false)
  const mini = miniStudio.scene
  const miniCam = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
  let minis: Built[] = []
  let miniFor = -1

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
  const camNow = new THREE.Vector3(0, 1, RAD + 7)
  const camTo = new THREE.Vector3()
  const offNow = new THREE.Vector2()
  let W = 1
  let H = 1
  const resize = () => {
    const r = o.stage.getBoundingClientRect()
    W = Math.max(1, Math.round(r.width))
    H = Math.max(1, Math.round(r.height))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(o.stage)

  let board = -1
  let face = -1
  let shown = 0
  let drag = 0
  let dragFade = 0
  let dragging = false
  let dragX = 0
  let moved = false
  let center = -1
  let hover = -1
  const pointer = new THREE.Vector2(9, 9)
  const looks = crew.map(() => new THREE.Vector2())
  const ray = new THREE.Raycaster()
  const zero = new THREE.Vector2()

  const onMove = (e: PointerEvent) => {
    const r = o.canvas.getBoundingClientRect()
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    if (dragging) {
      const dx = e.clientX - dragX
      if (Math.abs(dx) > 6) moved = true
      drag = -dx / Math.max(260, r.width * 0.28)
    }
  }
  const onDown = (e: PointerEvent) => {
    if (board >= 0) return
    dragging = true
    moved = false
    dragX = e.clientX
    drag = 0
  }
  const onUp = () => {
    if (!dragging) return
    dragging = false
    if (moved) {
      o.onDragEnd(shown)
      dragFade = drag
      drag = 0
    } else if (hover >= 0) o.onPick(hover, hover === center)
  }
  const onLeave = () => pointer.set(9, 9)
  o.canvas.addEventListener("pointermove", onMove)
  o.canvas.addEventListener("pointerdown", onDown)
  window.addEventListener("pointerup", onUp)
  o.canvas.addEventListener("pointerleave", onLeave)

  let visible = true
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
  io.observe(o.stage)

  let raf = 0
  let last = performance.now()
  let t = 0
  let primed = false
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!visible || document.hidden) return
    t += dt

    /* page scroll (or a drag) turns the ring, holding on each agent */
    const inBoard = board >= 0
    const rr = o.runway.getBoundingClientRect()
    const span = rr.height - o.stage.offsetHeight
    const p = span > 0 ? Math.min(1, Math.max(0, (o.stage.getBoundingClientRect().top - rr.top) / span)) : 0
    dragFade *= Math.pow(0.02, dt)
    const diff = inBoard ? ringDistance(board, shown, N) : detent(p * N) + drag + dragFade - shown
    shown = o.still ? shown + diff : shown + diff * (1 - Math.pow(0.0015, dt))
    const c = nextIndex(Math.round(shown), N, 0)
    if (c !== center) {
      center = c
      o.onCenter(c)
    }

    /* the camera frames the front agent inside the layout's frame, and glides between lineup and board */
    const sr = o.stage.getBoundingClientRect()
    const f = o.frame(inBoard)
    const box = f ? { x: f.left - sr.left, y: f.top - sr.top, w: f.width, h: f.height } : { x: W * 0.3, y: H * 0.15, w: W * 0.4, h: H * 0.6 }
    const hh = inBoard ? crew[board].h : HREF
    frameCamera(camera, W, H, box, hh, RAD, inBoard ? 0.84 : 0.7, inBoard ? 0 : SP * 4.6)
    camTo.copy(camera.position)
    const view = camera.view
    const ck = o.still || !primed ? 1 : 1 - Math.pow(0.004, dt)
    primed = true
    camNow.lerp(camTo, ck)
    if (view) {
      offNow.x += (view.offsetX - offNow.x) * ck
      offNow.y += (view.offsetY - offNow.y) * ck
      camera.setViewOffset(W, H, offNow.x, offNow.y, W, H)
    }
    camera.position.copy(camNow)
    camera.lookAt(0, (camNow.y - (camNow.z - RAD) * 0.1), RAD)
    camera.updateProjectionMatrix()

    /* hover */
    hover = -1
    if (Math.abs(pointer.x) <= 1 && !dragging && !inBoard) {
      ray.setFromCamera(pointer, camera)
      const hits = ray.intersectObjects(
        crew.flatMap((b) => b.hits),
        false,
      )
      if (hits.length) hover = crew.findIndex((b) => b.hits.includes(hits[0].object))
    }
    o.canvas.style.cursor = inBoard ? "default" : hover >= 0 ? "pointer" : dragging && moved ? "grabbing" : "grab"

    /* the turntable */
    /* one row, like a cast lineup: the middle agent steps forward, the row wraps off-screen */
    const spread = inBoard ? 3.2 : 1
    crew.forEach((b, i) => {
      const d = ringDistance(i, shown, N)
      const cur = (b.root.userData.r as number) ?? 1
      const r = cur + (spread - cur) * ck
      b.root.userData.r = r
      const near = Math.max(0, 1 - Math.abs(d))
      b.root.position.set(d * SP * r, 0, RAD - 0.9 + near * 0.9)
      b.root.rotation.y = -d * 0.16
      const front = Math.abs(d) < 0.5
      const dim = inBoard ? (i === board ? 0 : 1) : Math.min(1, Math.abs(d)) * 0.38
      const want = inBoard && i === board ? (face < 0 ? "idle" : STATES[face].id) : i === hover && front ? "delighted" : "idle"
      if (b.state !== want) setState(b, kit, want)
      const lk = looks[i]
      const lx = front && !inBoard && Math.abs(pointer.x) <= 1 ? pointer.x : 0
      const ly = front && !inBoard && Math.abs(pointer.y) <= 1 ? pointer.y : 0
      lk.x += (lx - lk.x) * Math.min(1, dt * 5)
      lk.y += (ly - lk.y) * Math.min(1, dt * 5)
      animate(b, AGENTS[i], t, dt, dim, o.still, lk)
      b.root.visible = !(inBoard && i !== board && r > 2.4)
    })

    renderer.setScissorTest(false)
    renderer.setViewport(0, 0, W, H)
    renderer.render(scene, camera)

    if (inBoard) {
      if (miniFor !== board) {
        minis.forEach((m) => {
          mini.remove(m.root)
          disposeTree(m.root)
        })
        minis = STATES.map((s, si) => {
          const m = buildAgent(kit, AGENTS[board], 10 + si)
          setState(m, kit, s.id)
          mini.add(m.root)
          return m
        })
        miniFor = board
      }
      const list = o.rects()
      renderer.setScissorTest(true)
      minis.forEach((m, si) => {
        const r = list[si]
        if (!r || r.width < 8 || r.height < 8) return
        const x = r.left - sr.left
        const y = sr.bottom - r.bottom
        renderer.setViewport(x, y, r.width, r.height)
        renderer.setScissor(x, y, r.width, r.height)
        minis.forEach((o2, j) => (o2.root.visible = j === si))
        animate(m, AGENTS[board], t, dt, 0, o.still, zero)
        miniCam.aspect = r.width / r.height
        miniCam.clearViewOffset()
        const mh = m.h + 0.25
        const d = Math.max(mh / 0.9 / (2 * TAN), (mh * 0.95) / (2 * TAN * miniCam.aspect))
        miniCam.position.set(0, mh * 0.5 + d * 0.08, d)
        miniCam.lookAt(0, mh * 0.47, 0)
        miniCam.updateProjectionMatrix()
        renderer.render(mini, miniCam)
      })
      renderer.setScissorTest(false)
    }
  }
  raf = requestAnimationFrame(tick)

  return {
    setBoard: (i) => {
      board = i
      if (i < 0) face = -1
    },
    setFace: (i) => {
      face = i
    },
    dispose: () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
      o.canvas.removeEventListener("pointermove", onMove)
      o.canvas.removeEventListener("pointerdown", onDown)
      window.removeEventListener("pointerup", onUp)
      o.canvas.removeEventListener("pointerleave", onLeave)
      disposeTree(scene)
      disposeTree(mini)
      disposeKit(kit)
      env.dispose()
      miniStudio.env.dispose()
      pmrem.dispose()
      miniStudio.pmrem.dispose()
      renderer.dispose()
    },
  }
}

/** The sign-up card's scene: the crew takes turns popping up from below the card's edge. */
function createPeek(canvas: HTMLCanvasElement, host: HTMLElement, still: boolean) {
  const renderer = makeRenderer(canvas, false)
  const kit = makeKit()
  const { scene, pmrem, env } = studio(renderer, false)
  const crew = AGENTS.map((a, i) => {
    const b = buildAgent(kit, a, 20 + i)
    b.root.position.x = (i - 2.5) * 1.45
    b.root.children.forEach((c) => {
      if (c.userData.blob) c.visible = false
    })
    scene.add(b.root)
    return b
  })
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)
  const resize = () => {
    const r = host.getBoundingClientRect()
    const W = Math.max(1, Math.round(r.width))
    const H = Math.max(1, Math.round(r.height))
    renderer.setSize(W, H, false)
    camera.aspect = W / H
    const d = Math.max(9.4 / (2 * TAN * camera.aspect), 2.6 / (2 * TAN))
    camera.position.set(0, 0.55, d)
    camera.lookAt(0, 0.55, 0)
    camera.updateProjectionMatrix()
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(host)
  let visible = false
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting))
  io.observe(host)
  let raf = 0
  let last = performance.now()
  let t = 0
  const zero = new THREE.Vector2()
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    if (!visible || document.hidden) return
    t += dt
    crew.forEach((b, i) => {
      const ph = still ? 0.3 : (t * 0.12 + i * 0.13) % 1
      const up = ph < 0.12 ? ph / 0.12 : ph < 0.55 ? 1 : ph < 0.67 ? 1 - (ph - 0.55) / 0.12 : 0
      const e = up * up * (3 - 2 * up)
      b.root.position.y = -1.7 + e * 1.25
      const want = e > 0.9 && i % 2 === 1 ? "delighted" : "idle"
      if (b.state !== want) setState(b, kit, want)
      animate(b, AGENTS[i], t, dt, 0, still, zero)
    })
    renderer.render(scene, camera)
  }
  raf = requestAnimationFrame(tick)
  return () => {
    cancelAnimationFrame(raf)
    ro.disconnect()
    io.disconnect()
    disposeTree(scene)
    disposeKit(kit)
    env.dispose()
    pmrem.dispose()
    renderer.dispose()
  }
}

export type AbLink = { label: string; href?: string; text?: string }
export type AbNavItem = { label: string; href?: string; items?: AbLink[] }

export type AbTier = {
  name: string
  text: string
  /** Monthly price for `included` tickets; null shows Custom. */
  price: number | null
  included?: number
  /** Price for every extra 1,000 tickets a month. */
  per1000?: number
  features: string[]
  button?: string
  featured?: boolean
}

export type AbQuote = { quote: string; name: string; role: string; company: string }

export type AbFaq = { q: string; a: string }

function clamp(v: number, a: number, b: number) {
  return v < a ? a : v > b ? b : v
}

/** "{brand}" in default copy becomes the brand name. */
function fill(text: string, brand: string) {
  return text.split("{brand}").join(brand)
}

/** 1240 -> "1,240"; decimals as asked. */
function fmt(n: number, decimals = 0) {
  const fixed = Math.abs(n).toFixed(decimals)
  const [int, dec] = fixed.split(".")
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
  return (n < 0 ? "-" : "") + grouped + (dec ? "." + dec : "")
}

/** A tier's monthly price at a ticket volume, with the yearly discount applied. */
function tierPrice(tier: { price: number | null; included?: number; per1000?: number }, tickets: number, yearly: boolean, discount: number) {
  if (tier.price === null) return null
  const extra = tier.per1000 && tier.included ? Math.max(0, tickets - tier.included) : 0
  const monthly = tier.price + Math.ceil(extra / 1000) * (tier.per1000 || 0)
  return Math.round(yearly ? monthly * (1 - discount) : monthly)
}

/** Whether a tier covers a volume at all (Starter stops at its allowance). */
function tierFits(tier: { price: number | null; included?: number; per1000?: number }, tickets: number) {
  if (tier.price === null) return true
  if (!tier.included) return true
  return tickets <= tier.included || !!tier.per1000
}

function validEmail(v: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
}

/** Initials for an avatar: "Maya Okafor" -> "MO". */
function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return ((parts[0] || "")[0] || "").toUpperCase() + ((parts.length > 1 ? parts[parts.length - 1][0] : "") || "").toUpperCase()
}

/** A hue from a string, for avatar tints. */
function hueOf(s: string) {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return h
}


/** Whether the element is on screen now, and whether it has ever been. */
function useInView(ref: { current: Element | null }, margin = "0px", threshold = 0) {
  const [state, setState] = React.useState({ seen: false, now: false })
  React.useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver !== "function") {
      setState({ seen: true, now: true })
      return
    }
    const io = new IntersectionObserver(
      ([e]) => setState((s) => ({ seen: s.seen || e.isIntersecting, now: e.isIntersecting })),
      { rootMargin: margin, threshold }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [ref, margin, threshold])
  return state
}

/** Eases a number toward its target. */
function useTween(target: number, run: boolean, ms = 900) {
  const [v, setV] = React.useState(run ? 0 : target)
  const from = React.useRef(0)
  const cur = React.useRef(v)
  cur.current = v
  React.useEffect(() => {
    if (!run) return
    from.current = cur.current
    const start = performance.now()
    let id = 0
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / ms)
      const e = 1 - Math.pow(1 - k, 3)
      setV(from.current + (target - from.current) * e)
      if (k < 1) id = requestAnimationFrame(step)
    }
    id = requestAnimationFrame(step)
    return () => cancelAnimationFrame(id)
  }, [target, run, ms])
  return run ? v : target
}

/* ---------- icons and small pieces ---------- */

const I = {
  arrow: "M5 12h13m-5-5 5 5-5 5",
  down: "m6 9 6 6 6-6",
  check: "m5 12.5 4.2 4.2L19 7",
  plus: "M12 5v14M5 12h14",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  inbox: "M4 13.5 6.5 5h11l2.5 8.5V19H4v-5.5Zm0 0h5l1 2h4l1-2h5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Zm-6 9c.6-3.2 3-5 6-5s5.4 1.8 6 5m1-9.2a3 3 0 1 0 0-5.8M17.5 15c2 .5 3.2 2.1 3.5 5",
  spark: "M12 3.5 13.8 9l5.7 1.9-5.7 1.9L12 18.5l-1.8-5.7L4.5 11l5.7-1.9L12 3.5Z",
  hand: "M8 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1V4.5a1.5 1.5 0 0 1 3 0V11m0-.5V6a1.5 1.5 0 0 1 3 0v7c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-1.8-3a1.5 1.5 0 0 1 2.6-1.5L8 13",
  mail: "M4 6.5h16v11H4v-11Zm0 .5 8 6 8-6",
  chat: "M5 5.5h14v10H10l-4 3.5v-3.5H5v-10Z",
  phone: "M8 3.5h8a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Zm3 14h2",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4",
  book: "M5 4.5h9a3 3 0 0 1 3 3V20a2.5 2.5 0 0 0-2.5-2.5H5v-13Zm12 3a3 3 0 0 1 3-3v13a2.5 2.5 0 0 0-2.5 2.5",
  bag: "M5.5 8h13l-1 12h-11l-1-12Zm3.5 0V6.5a3 3 0 0 1 6 0V8",
  doc: "M7 3.5h7l4 4V20.5H7v-17Zm7 0v4h4M9.5 12h6m-6 3.5h6",
  history: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4m4-1v5l3 2",
  shield: "M12 3.5 19 6v5.5c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6l7-2.5Zm-3 8.5 2.2 2.2L15.5 10",
  lock: "M6.5 11h11v9h-11v-9Zm2.5 0V8a3 3 0 0 1 6 0v3m-3 3.5v2",
  key: "M14.5 9.5a4 4 0 1 1-1.2-2.8 4 4 0 0 1 1.2 2.8Zm-1.2 2.8L20 19m-3-3 2-2",
  eye: "M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Zm9.5 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  tag: "M4 4.5h7.5l8.5 8.5-7 7-8.5-8.5V4.5Zm4 4h.01",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm12-10a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM6 15V9a4 4 0 0 1 4-4h4M18 9v6a4 4 0 0 1-4 4h-4",
  chart: "M4 20V4m0 16h16M8 16v-4m4 4V8m4 8v-6",
  bolt: "M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z",
  play: "M8 5.5v13l11-6.5-11-6.5Z",
  pause: "M8 5v14M16 5v14",
  prev: "m14.5 6-6 6 6 6",
  next: "m9.5 6 6 6-6 6",
  x: "M5 4.5h4.5L19 19.5h-4.5L5 4.5Zm14 0-5.5 6.2M5 19.5l5.6-6.3",
  in: "M5 9.5v10m0-14v.01M9.5 19.5v-6a3.5 3.5 0 0 1 7 0v6M9.5 9.5v10",
  ig: "M7.5 4h9A3.5 3.5 0 0 1 20 7.5v9a3.5 3.5 0 0 1-3.5 3.5h-9A3.5 3.5 0 0 1 4 16.5v-9A3.5 3.5 0 0 1 7.5 4Zm4.5 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm4.5-8.5h.01",
  clock: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm0-12v4.5l3 2",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0-12.5V5m0 14v1.5M3.5 12H5m14 0h1.5M6 6l1 1m10 10 1 1M6 18l1-1M17 7l1-1",
} as { [k: string]: string }

function Icon({ d, size = 16, stroke = 1.6, className }: { d: string; size?: number; stroke?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ maxWidth: "none" }}>
      <path d={I[d] || d} />
    </svg>
  )
}

/** The mark: a felt sprout in a soft ink square. */
function Mark({ size = 26 }: { size?: number }) {
  return (
    <svg className="ab-mark" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" style={{ maxWidth: "none" }}>
      <rect width="24" height="24" rx="7" fill="var(--ab-ink)" />
      <path d="M12 19v-6.5" stroke="var(--ab-lime)" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M11.8 13.2C8.6 13.8 5.8 12 5.4 8.4c3.6-.4 6.2 1.4 6.4 4.8Z" fill="var(--ab-lime)" />
      <path d="M12.2 13.2c3.2.6 6-1.2 6.4-4.8-3.6-.4-6.2 1.4-6.4 4.8Z" fill="var(--ab-lime)" />
    </svg>
  )
}

/** A tiny sprout, used as a bullet. */
function Bud() {
  return (
    <svg className="ab-bud" width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" style={{ maxWidth: "none" }}>
      <path d="M6 11V6.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" fill="none" />
      <path d="M5.9 6.6C3.9 7 2.1 5.9 1.8 3.6c2.3-.2 4 .9 4.1 3Z" fill="currentColor" />
      <path d="M6.1 6.6c2 .4 3.8-.7 4.1-3-2.3-.2-4 .9-4.1 3Z" fill="currentColor" opacity=".7" />
    </svg>
  )
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <p className="ab-eyebrow">
      <Bud />
      {children}
    </p>
  )
}

/** A serif heading: the first line in ink, the rest softer. */
function Title({ text, as = "h2", className, id }: { text: string; as?: "h1" | "h2" | "h3"; className?: string; id?: string }) {
  const [first, ...rest] = text.split("\n")
  const Tag = as
  return (
    <Tag className={"ab-title" + (className ? " " + className : "")} id={id}>
      <span className="ab-title-a">{first}</span>
      {rest.length > 0 && (
        <>
          {" "}
          <span className="ab-title-b">{rest.join(" ")}</span>
        </>
      )}
    </Tag>
  )
}

function Avatar({ name, size = 28, brand }: { name: string; size?: number; brand?: boolean }) {
  if (brand) {
    return (
      <span className="ab-avatar ab-avatar-brand" style={{ width: size, height: size }} aria-hidden="true">
        <Mark size={size} />
      </span>
    )
  }
  const h = hueOf(name)
  return (
    <span className="ab-avatar" style={{ width: size, height: size, fontSize: size * 0.38, background: "hsl(" + h + " 38% 88%)", color: "hsl(" + h + " 32% 30%)" }} aria-hidden="true">
      {initials(name)}
    </span>
  )
}

/** A made-up company's wordmark: a small drawn glyph and the name. */
function Logo({ name, className }: { name: string; className?: string }) {
  const { logos } = React.useContext(BrandCtx)
  const at = logos.indexOf(name)
  const n = (at > -1 ? at : hueOf(name)) % 8
  const glyph = [
    <circle key="a" cx="9" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeDasharray="28 10" />,
    <rect key="b" x="3" y="3" width="12" height="12" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />,
    <path key="c" d="M2 14 9 3l7 11H2Z" fill="currentColor" />,
    <path key="d" d="M11 2.4a7 7 0 1 0 4.6 11.7A5.6 5.6 0 0 1 11 2.4Z" fill="currentColor" />,
    <path key="e" d="M3 9h12M9 3v12M4.8 4.8l8.4 8.4M13.2 4.8l-8.4 8.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />,
    <path key="f" d="M3 13c2-6 10-6 12 0M5 9c1.5-3 6.5-3 8 0" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
    <path key="g" d="M9 1.8 16.2 9 9 16.2 1.8 9 9 1.8Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
    <path key="h" d="M3 4.5h12M3 9h8M3 13.5h12" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
  ][n]
  return (
    <span className={"ab-logo" + (className ? " " + className : "")}>
      <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true" style={{ maxWidth: "none" }}>
        {glyph}
      </svg>
      {name}
    </span>
  )
}

function Button({ children, onClick, variant = "solid", className, type = "button", disabled, arrow }: { children: React.ReactNode; onClick?: () => void; variant?: "solid" | "ghost" | "line"; className?: string; type?: "button" | "submit"; disabled?: boolean; arrow?: boolean }) {
  return (
    <button type={type} className={"ab-btn ab-btn-" + variant + (className ? " " + className : "")} onClick={onClick} disabled={disabled}>
      <span>{children}</span>
      {arrow && <Icon d="arrow" size={15} className="ab-btn-arrow" />}
    </button>
  )
}

/* ---------- nav ---------- */

function Nav({ brand, logo, items, login, cta }: { brand: string; logo?: React.ReactNode; items: AbNavItem[]; login: AbLink | null; cta: string }) {
  const { start, go } = React.useContext(BrandCtx)
  const [scrolled, setScrolled] = React.useState(false)
  const [open, setOpen] = React.useState(-1)
  const [sheet, setSheet] = React.useState(false)
  const ref = React.useRef(null as HTMLElement | null)
  const closeT = React.useRef(0)
  React.useEffect(() => {
    const on = () => {
      const el = ref.current
      if (!el) return
      setScrolled(el.getBoundingClientRect().top <= 0 && (window.scrollY > 8 || el.parentElement!.getBoundingClientRect().top < -8))
    }
    on()
    document.addEventListener("scroll", on, { capture: true, passive: true })
    return () => document.removeEventListener("scroll", on, { capture: true })
  }, [])
  React.useEffect(() => {
    if (open < 0 && !sheet) return
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(-1)
        setSheet(false)
      }
    }
    const away = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(-1)
    }
    document.addEventListener("keydown", key)
    document.addEventListener("pointerdown", away)
    return () => {
      document.removeEventListener("keydown", key)
      document.removeEventListener("pointerdown", away)
    }
  }, [open, sheet])
  const follow = (href?: string) => (e: React.MouseEvent) => {
    if (href && href.startsWith("#")) {
      e.preventDefault()
      setOpen(-1)
      setSheet(false)
      go(href.slice(1))
    } else if (!href) e.preventDefault()
  }
  const hold = (i: number) => {
    window.clearTimeout(closeT.current)
    setOpen(i)
  }
  const drop = () => {
    window.clearTimeout(closeT.current)
    closeT.current = window.setTimeout(() => setOpen(-1), 160)
  }
  return (
    <header ref={ref} className="ab-nav" data-scrolled={scrolled || sheet ? "" : undefined}>
      <div className="ab-wrap ab-nav-row">
        <a href="#top" className="ab-brand" onClick={follow("#top")} aria-label={brand + ", back to top"}>
          {logo || <Mark />}
          <span>{brand}</span>
        </a>
        <nav className="ab-nav-links" aria-label="Main">
          {items.map((it, i) =>
            it.items ? (
              <div key={it.label} className="ab-nav-item" onPointerEnter={(e) => e.pointerType === "mouse" && hold(i)} onPointerLeave={(e) => e.pointerType === "mouse" && drop()}>
                <button
                  type="button"
                  className="ab-nav-link"
                  aria-expanded={open === i}
                  aria-haspopup="true"
                  onClick={() => setOpen(open === i ? -1 : i)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault()
                      setOpen(i)
                      window.setTimeout(() => {
                        const a = ref.current && (ref.current.querySelector(".ab-menu a") as HTMLElement | null)
                        if (a) a.focus()
                      }, 30)
                    }
                  }}
                >
                  {it.label}
                  <Icon d="down" size={13} className="ab-chev" />
                </button>
                <div className="ab-menu" data-open={open === i ? "" : undefined} role="menu" aria-label={it.label}>
                  <div className="ab-menu-list">
                    {it.items.map((s) => (
                      <a key={s.label} role="menuitem" href={s.href || "#"} onClick={follow(s.href)} className="ab-menu-link" tabIndex={open === i ? 0 : -1}>
                        <b>{s.label}</b>
                        {s.text && <span>{s.text}</span>}
                      </a>
                    ))}
                  </div>
                  <a href="#top" className="ab-menu-feature" onClick={follow("#top")} tabIndex={open === i ? 0 : -1}>
                    <span className="ab-menu-art" />
                    <b>Meet the crew</b>
                    <span>Scroll the lineup at the top of this page.</span>
                  </a>
                </div>
              </div>
            ) : (
              <a key={it.label} className="ab-nav-link" href={it.href || "#"} onClick={follow(it.href)}>
                {it.label}
              </a>
            )
          )}
        </nav>
        <div className="ab-nav-actions">
          {login && (
            <a className="ab-nav-link ab-login" href={login.href || "#"} onClick={follow(login.href)}>
              {login.label}
            </a>
          )}
          <Button onClick={() => start()} className="ab-nav-cta">
            {cta}
          </Button>
          <button type="button" className="ab-burger" aria-label={sheet ? "Close menu" : "Open menu"} aria-expanded={sheet} onClick={() => setSheet(!sheet)}>
            <Icon d={sheet ? "close" : "menu"} size={20} />
          </button>
        </div>
      </div>
      <div className="ab-sheet" data-open={sheet ? "" : undefined} aria-hidden={!sheet}>
        <div className="ab-wrap">
          {items.map((it) => (
            <div key={it.label} className="ab-sheet-group">
              {it.items ? (
                <>
                  <p className="ab-sheet-head">{it.label}</p>
                  {it.items.map((s) => (
                    <a key={s.label} href={s.href || "#"} onClick={follow(s.href)} tabIndex={sheet ? 0 : -1}>
                      {s.label}
                    </a>
                  ))}
                </>
              ) : (
                <a href={it.href || "#"} onClick={follow(it.href)} tabIndex={sheet ? 0 : -1} className="ab-sheet-top">
                  {it.label}
                </a>
              )}
            </div>
          ))}
          <div className="ab-sheet-actions">
            {login && (
              <a href={login.href || "#"} onClick={follow(login.href)} tabIndex={sheet ? 0 : -1} className="ab-btn ab-btn-line">
                <span>{login.label}</span>
              </a>
            )}
            <Button
              onClick={() => {
                setSheet(false)
                start()
              }}
            >
              {cta}
            </Button>
          </div>
        </div>
      </div>
    </header>
  )
}

function LogoStrip({ logos, label }: { logos: string[]; label?: string }) {
  const row = [...logos, ...logos]
  return (
    <div className="ab-logos" aria-label={label || "Teams using it"}>
      <div className="ab-logos-track">
        {row.map((l, i) => (
          <Logo key={i} name={l} className={i >= logos.length ? "ab-dup" : undefined} />
        ))}
      </div>
    </div>
  )
}

function Security({ data }: { data: NonNullable<AbProps["security"]> }) {
  const { brand } = React.useContext(BrandCtx)
  const items = data.items || SECURITY
  return (
    <section className="ab-section ab-band" data-sec="security" aria-labelledby="ab-security-title">
      <div className="ab-wrap ab-center">
        {data.eyebrow && <Eyebrow>{fill(data.eyebrow, brand)}</Eyebrow>}
        <Title text={fill(data.title || "", brand)} className="ab-rise" id="ab-security-title" />
        {data.text && <p className="ab-sub ab-rise">{fill(data.text, brand)}</p>}
        <div className="ab-sec-grid">
          {items.map((s) => (
            <article key={s.title} className="ab-sec ab-rise">
              <span className="ab-sec-icon">
                <Icon d={s.icon || "shield"} size={18} />
              </span>
              <h3>{fill(s.title, brand)}</h3>
              <p>{fill(s.text, brand)}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- pricing ---------- */


function Price({ value }: { value: number }) {
  const v = useTween(value, true, 450)
  return <>{"$" + fmt(Math.round(v))}</>
}

function Pricing({ data, logos }: { data: NonNullable<AbProps["pricing"]>; logos: string[] | null }) {
  const { brand, start, sales } = React.useContext(BrandCtx)
  const tiers = data.tiers || TIERS
  const discount = data.yearlyDiscount === undefined ? 0.2 : data.yearlyDiscount
  const [yearly, setYearly] = React.useState(false)
  const [vi, setVi] = React.useState(3)
  const tickets = VOLUMES[vi]
  return (
    <section className="ab-section" data-sec="pricing" aria-labelledby="ab-pricing-title">
      <div className="ab-wrap ab-center">
        {data.eyebrow && <Eyebrow>{fill(data.eyebrow, brand)}</Eyebrow>}
        <Title text={fill(data.title || "", brand)} className="ab-rise" id="ab-pricing-title" />
        <div className="ab-price-controls ab-rise">
          <div className="ab-toggle" role="radiogroup" aria-label="Billing">
            <button type="button" role="radio" aria-checked={!yearly} onClick={() => setYearly(false)}>
              Monthly
            </button>
            <button type="button" role="radio" aria-checked={yearly} onClick={() => setYearly(true)}>
              Yearly <em>save {Math.round(discount * 100)}%</em>
            </button>
          </div>
          <label className="ab-volume">
            <span>
              Runs a month <b>{fmt(tickets)}</b>
            </span>
            <input type="range" min={0} max={VOLUMES.length - 1} step={1} value={vi} onChange={(e) => setVi(Number(e.target.value))} aria-valuetext={fmt(tickets) + " runs a month"} style={{ ["--p" as string]: (vi / (VOLUMES.length - 1)) * 100 + "%" } as React.CSSProperties} />
          </label>
        </div>
        <div className="ab-tiers">
          {tiers.map((t) => {
            const price = tierPrice(t, tickets, yearly, discount)
            const fits = tierFits(t, tickets)
            return (
              <article key={t.name} className="ab-tier ab-rise" data-featured={t.featured ? "" : undefined} data-dim={fits ? undefined : ""}>
                {t.featured && (
                  <div className="ab-tier-art" aria-hidden="true" />
                )}
                <div className="ab-tier-body">
                  <p className="ab-tier-name">
                    {t.name}
                    {t.featured && <span className="ab-flag">Most popular</span>}
                  </p>
                  <p className="ab-tier-price">
                    {price === null ? <b>Custom</b> : <b><Price value={price} /></b>}
                    {price !== null && <span>/ month{yearly && price > 0 ? ", billed yearly" : ""}</span>}
                  </p>
                  <p className="ab-tier-text">{fill(t.text, brand)}</p>
                  {!fits && <p className="ab-tier-warn">Covers up to {fmt(t.included || 0)} runs a month.</p>}
                  <p className="ab-tier-inc">Includes</p>
                  <ul>
                    {t.features.map((f) => (
                      <li key={f}>
                        <Icon d="check" size={14} stroke={2} />
                        {fill(f, brand)}
                      </li>
                    ))}
                  </ul>
                  <Button variant={t.featured ? "solid" : "line"} className="ab-wide" onClick={() => (t.price === null ? sales() : start())}>
                    {fill(t.button || "Get started", brand)}
                  </Button>
                </div>
              </article>
            )
          })}
        </div>
        {logos && logos.length > 0 && (
          <div className="ab-trust ab-rise">
            <p>{fill(data.trust || "Trusted by 1,200+ support teams", brand)}</p>
            <div>
              {logos.slice(0, 5).map((l) => (
                <Logo key={l} name={l} />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  )
}


/* ---------- the wall of quotes ---------- */

function QuoteCard({ q, dup }: { q: AbQuote; dup?: boolean }) {
  const { brand } = React.useContext(BrandCtx)
  return (
    <figure className={"ab-quote" + (dup ? " ab-dup" : "")} aria-hidden={dup || undefined}>
      <Logo name={q.company} />
      <blockquote>{"“" + fill(q.quote, brand) + "”"}</blockquote>
      <figcaption>
        <Avatar name={q.name} size={30} />
        <span>
          <b>{q.name}</b>
          {q.role}, {q.company}
        </span>
      </figcaption>
    </figure>
  )
}

function Testimonials({ data }: { data: NonNullable<AbProps["testimonials"]> }) {
  const { brand } = React.useContext(BrandCtx)
  const items = data.items || QUOTES
  const cols = [0, 1, 2].map((c) => items.filter((_, i) => i % 3 === c))
  return (
    <section className="ab-section" data-sec="voices" aria-labelledby="ab-voices-title">
      <div className="ab-wrap">
        {data.eyebrow && <Eyebrow>{fill(data.eyebrow, brand)}</Eyebrow>}
        <Title text={fill(data.title || "", brand)} className="ab-rise" id="ab-voices-title" />
        <div className="ab-wall ab-rise">
          {cols.map((col, c) => (
            <div key={c} className="ab-wall-col" data-c={c}>
              <div className="ab-wall-track" style={{ animationDuration: 34 + c * 7 + "s" }}>
                {col.map((q, i) => (
                  <QuoteCard key={"a" + i} q={q} />
                ))}
                {col.map((q, i) => (
                  <QuoteCard key={"b" + i} q={q} dup />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- questions ---------- */

function Faq({ data }: { data: NonNullable<AbProps["faq"]> }) {
  const { brand } = React.useContext(BrandCtx)
  const items = data.items || FAQ
  const [open, setOpen] = React.useState(-1)
  const half = Math.ceil(items.length / 2)
  const cols = [items.slice(0, half), items.slice(half)]
  const uid = React.useId().replace(/:/g, "")
  return (
    <section className="ab-section" data-sec="faq" aria-labelledby="ab-faq-title">
      <div className="ab-wrap">
        {data.eyebrow && <Eyebrow>{fill(data.eyebrow, brand)}</Eyebrow>}
        <Title text={fill(data.title || "", brand)} className="ab-rise" id="ab-faq-title" />
        <div className="ab-faq">
          {cols.map((col, c) => (
            <div key={c} className="ab-faq-col ab-rise">
              {col.map((f, k) => {
                const i = c * half + k
                const on = open === i
                return (
                  <div key={i} className="ab-qa" data-open={on ? "" : undefined}>
                    <button type="button" aria-expanded={on} aria-controls={uid + "-a" + i} id={uid + "-q" + i} onClick={() => setOpen(on ? -1 : i)}>
                      {fill(f.q, brand)}
                      <span className="ab-qa-icon" aria-hidden="true">
                        <Icon d="plus" size={16} />
                      </span>
                    </button>
                    <div className="ab-qa-a" id={uid + "-a" + i} role="region" aria-labelledby={uid + "-q" + i}>
                      <div>
                        <p>{fill(f.a, brand)}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

/* ---------- sign-up band ---------- */

function Cta({ data, onGetStarted, inputRef }: { data: NonNullable<AbProps["cta"]>; onGetStarted?: AbGetStarted; inputRef: { current: HTMLInputElement | null } }) {
  const { brand } = React.useContext(BrandCtx)
  const [email, setEmail] = React.useState("")
  const [state, setState] = React.useState("idle" as "idle" | "invalid" | "sending" | "done" | "error")
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (state === "sending") return
    if (!validEmail(email)) {
      setState("invalid")
      if (inputRef.current) inputRef.current.focus()
      return
    }
    setState("sending")
    let ok = true
    try {
      if (onGetStarted) {
        const res = await onGetStarted(email.trim())
        if (res === false) ok = false
      } else await new Promise((r) => window.setTimeout(r, 900))
    } catch {
      ok = false
    }
    setState(ok ? "done" : "error")
  }
  const msg = state === "invalid" ? "That doesn't look like a work email yet." : state === "error" ? "Something went wrong. Try again in a moment." : state === "done" ? "Check " + email.trim() + " for your crew plan." : ""
  return (
    <section className="ab-section ab-cta-sec" data-sec="start" aria-labelledby="ab-cta-title">
      <div className="ab-wrap">
        <div className="ab-cta ab-rise">
          <div className="ab-cta-copy">
            <Title text={fill(data.title || "", brand)} id="ab-cta-title" />
            {data.text && <p className="ab-sub">{fill(data.text, brand)}</p>}
            {state === "done" ? (
              <p className="ab-done" role="status">
                <span>
                  <Icon d="check" size={16} stroke={2} />
                </span>
                {msg}
              </p>
            ) : (
              <form className="ab-form" onSubmit={submit} noValidate>
                <label className="ab-visually-hidden" htmlFor="ab-email">
                  Work email
                </label>
                <input
                  ref={inputRef}
                  id="ab-email"
                  type="email"
                  autoComplete="email"
                  placeholder={data.placeholder || "you@company.com"}
                  value={email}
                  aria-invalid={state === "invalid" || undefined}
                  aria-describedby="ab-email-msg"
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (state === "invalid" || state === "error") setState("idle")
                  }}
                />
                <Button type="submit" disabled={state === "sending"} arrow={state !== "sending"}>
                  {state === "sending" ? "Setting up" : fill(data.button || "Get started", brand)}
                </Button>
              </form>
            )}
            <p className="ab-form-msg" id="ab-email-msg" role="alert" data-show={msg && state !== "done" ? "" : undefined}>
              {state !== "done" ? msg : ""}
            </p>
          </div>
          <div className="ab-cta-art">
            <PeekScene />
            <div className="ab-card ab-morning">
              <p className="ab-morning-head">
                <Icon d="sun" size={15} />
                {fill(data.morning || "Good morning, Priya", brand)}
              </p>
              <p className="ab-morning-sub">While you slept, the crew:</p>
              <div className="ab-morning-stats">
                <span>
                  <b>1,208</b>runs
                </span>
                <span>
                  <b>9</b>for you
                </span>
                <span>
                  <b>0</b>incidents
                </span>
              </div>
              {(data.waiting || WAITING).slice(0, 4).map((w) => (
                <div key={w.name + w.subject} className="ab-morning-row">
                  <Avatar name={w.name} size={24} />
                  <span>
                    <b>{w.name}</b>
                    {w.subject}
                  </span>
                  <i>{w.tag}</i>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- footer ---------- */

function Footer({ data, brand, logo }: { data: NonNullable<AbProps["footer"]>; brand: string; logo?: React.ReactNode }) {
  const { go } = React.useContext(BrandCtx)
  const cols = data.columns || FOOTER
  const link = (l: AbLink) => (e: React.MouseEvent) => {
    if (l.href && l.href.startsWith("#")) {
      e.preventDefault()
      go(l.href.slice(1))
    } else if (!l.href) e.preventDefault()
  }
  return (
    <footer className="ab-footer">
      <div className="ab-wrap">
        <div className="ab-foot-top">
          <div className="ab-foot-brand">
            <a href="#top" className="ab-brand" onClick={link({ label: "", href: "#top" })}>
              {logo || <Mark />}
              <span>{brand}</span>
            </a>
            {data.tagline && <p>{fill(data.tagline, brand)}</p>}
            <div className="ab-socials">
              {[
                ["x", "X"],
                ["in", "LinkedIn"],
                ["ig", "Instagram"],
              ].map(([d, l]) => (
                <a key={d} href="#" onClick={(e) => e.preventDefault()} aria-label={brand + " on " + l}>
                  <Icon d={d} size={16} />
                </a>
              ))}
            </div>
          </div>
          {cols.map((c) => (
            <nav key={c.title} className="ab-foot-col" aria-label={c.title}>
              <p>{c.title}</p>
              {c.links.map((l) => (
                <a key={l.label} href={l.href || "#"} onClick={link(l)}>
                  {l.label}
                </a>
              ))}
            </nav>
          ))}
        </div>
        <div className="ab-foot-bottom">
          <p>{fill(data.legal || "© 2026 {brand}. All rights reserved.", brand)}</p>
          <p className="ab-status">
            <i />
            {data.status || "All systems normal"}
          </p>
        </div>
      </div>
    </footer>
  )
}
/* ---------- motion preference ---------- */

function useReducedMotion() {
  const [reduced, setReduced] = React.useState(false)
  React.useEffect(() => {
    if (typeof matchMedia !== "function") return
    const mq = matchMedia("(prefers-reduced-motion: reduce)")
    const on = () => setReduced(mq.matches)
    on()
    mq.addEventListener("change", on)
    return () => mq.removeEventListener("change", on)
  }, [])
  return reduced
}

const BrandCtx = React.createContext({ brand: "Abenor", logos: [] as string[], start: (() => {}) as (e?: string) => void, sales: (() => {}) as () => void, go: ((id: string) => {}) as (id: string) => void, reduced: false })

/* ---------- hand-drawn bits ---------- */

/** A monoline cartoon hand, cuff on the left, index finger pointing right. */
function PointHand({ className }: { className?: string }) {
  return (
    <svg className={"ab-handsvg" + (className ? " " + className : "")} viewBox="0 0 132 66" aria-hidden="true">
      <path className="ab-hfill" d="M4 20h20v30H4zM24 22c8-5 18-7 28-6 4 .4 7 2 9 4l52 .5c6 0 9 3 9 6.5S119 33 113 33l-38 .2c3 1 4 4 3 6.5-1 2.5-3.5 3.5-6.5 3.5 2.5 1.2 3.2 4 2 6.3-1.3 2.3-4 3-7 2.5 1.8 1.5 2 4 .5 5.8-1.6 2-4.6 2.3-8 2H40c-7 0-12-2-16-6z" />
      <path className="ab-hline" d="M4 20h20v30H4zM24 22c8-5 18-7 28-6 4 .4 7 2 9 4l52 .5c6 0 9 3 9 6.5S119 33 113 33l-38 .2M75 33.2c3 1 4 4 3 6.5-1 2.5-3.5 3.5-6.5 3.5H60M71.5 43.2c2.5 1.2 3.2 4 2 6.3-1.3 2.3-4 3-7 2.5H57M66.5 52c1.8 1.5 2 4 .5 5.8-1.6 2-4.6 2.3-8 2H40c-7 0-12-2-16-6M61 20.5c-3 2-4 5.5-3 9.5" />
    </svg>
  )
}

/** A monoline hand holding a pencil, writing towards the right. */
function PencilHand({ className }: { className?: string }) {
  return (
    <svg className={"ab-handsvg" + (className ? " " + className : "")} viewBox="0 0 150 80" aria-hidden="true">
      <path className="ab-hfill" d="M96 30l44 30-6 6-44-28z" />
      <path className="ab-hline" d="M96 30l44 30-6 6-44-28zM134 66l6 6 0-12M104 36l-6 6" />
      <path className="ab-hfill" d="M4 22h20v30H4zM24 24c10-6 26-8 40-4 10 3 20 6 30 10 5 2 6 6 3 9-2 2-6 2-10 1l-12-3c3 3 3 7 0 9.5-3 2.5-7 2-10 0 1 3 0 6-3 7.5-3 1.5-6 .5-8-1.5-2 2-6 3-9 1.5L24 54z" />
      <path className="ab-hline" d="M4 22h20v30H4zM24 24c10-6 26-8 40-4 10 3 20 6 30 10 5 2 6 6 3 9-2 2-6 2-10 1l-12-3M75 37c3 3 3 7 0 9.5-3 2.5-7 2-10 0M65 46.5c1 3 0 6-3 7.5-3 1.5-6 .5-8-1.5M54 52.5c-2 2-6 3-9 1.5L24 54" />
    </svg>
  )
}

/* ---------- the crew: lineup and boards ---------- */

function Crew({ height }: { height: string }) {
  const { reduced, start } = React.useContext(BrandCtx)
  const N = AGENTS.length
  const runwayRef = React.useRef(null as HTMLDivElement | null)
  const stageRef = React.useRef(null as HTMLDivElement | null)
  const canvasRef = React.useRef(null as HTMLCanvasElement | null)
  const engine = React.useRef(null as Engine | null)
  const [center, setCenter] = React.useState(0)
  const [open, setOpen] = React.useState(-1)
  const [closing, setClosing] = React.useState(false)
  const [face, setFace] = React.useState(-1)
  const [ok3d, setOk3d] = React.useState(true)
  const faceHold = React.useRef(0)

  /* page scroll decides who stands in front */
  const progress = () => {
    const run = runwayRef.current
    const st = stageRef.current
    if (!run || !st) return { top: 0, span: 0, p: 0 }
    const r = run.getBoundingClientRect()
    const span = r.height - st.offsetHeight
    const stTop = parseFloat(getComputedStyle(st).top) || 0
    return { top: scrollY + r.top - stTop, span, p: span > 0 ? Math.min(1, Math.max(0, (st.getBoundingClientRect().top - r.top) / span)) * N : 0 }
  }
  const scrollToPos = (x: number) => {
    const { top, span } = progress()
    const k = Math.min(N, Math.max(0, Math.round(x)))
    scrollTo({ top: top + (span * k) / N + 1, behavior: reduced ? "auto" : "smooth" })
  }
  const scrollToAgent = (i: number) => {
    const { p } = progress()
    let to = p + ringDistance(i, p, N)
    if (to < -0.01) to += N
    if (to > N + 0.01) to -= N
    scrollToPos(to)
  }
  const openBoard = (i: number) => {
    setFace(-1)
    faceHold.current = 0
    setClosing(false)
    setOpen(i)
  }
  const closeBoard = () => {
    if (reduced) return setOpen(-1)
    setClosing(true)
    window.setTimeout(() => {
      setOpen(-1)
      setClosing(false)
    }, 360)
  }
  const step = (d: number) => {
    setFace(-1)
    faceHold.current = 0
    setOpen((cur) => nextIndex(cur, N, d))
  }
  type Handlers = { pick: (i: number, c: boolean) => void; drag: (p: number) => void }
  const handlers = React.useRef({ pick: () => undefined, drag: () => undefined } as Handlers)
  handlers.current.pick = (i, isCenter) => (isCenter ? openBoard(i) : scrollToAgent(i))
  handlers.current.drag = (pos) => scrollToPos(pos)
  const boardOpen = React.useRef(false)
  boardOpen.current = open >= 0 && !closing

  React.useEffect(() => {
    const canvas = canvasRef.current
    const stage = stageRef.current
    const runway = runwayRef.current
    if (!canvas || !stage || !runway) return
    let e: Engine | null = null
    try {
      e = createEngine({
        canvas,
        stage,
        runway,
        still: reduced,
        frame: (b) => {
          const el = stage.querySelector(b ? ".ab-holefig" : ".ab-crewframe")
          return el ? el.getBoundingClientRect() : null
        },
        rects: () => Array.from(stage.querySelectorAll(".ab-statefig")).map((n) => n.getBoundingClientRect()),
        onCenter: (i) => setCenter(i),
        onPick: (i, c) => handlers.current.pick(i, c),
        onDragEnd: (pos) => handlers.current.drag(pos),
      })
    } catch {
      setOk3d(false)
      return
    }
    engine.current = e
    return () => {
      if (e) e.dispose()
      engine.current = null
    }
  }, [reduced])

  React.useEffect(() => {
    if (engine.current) engine.current.setBoard(closing ? -1 : open)
  }, [open, closing])
  React.useEffect(() => {
    if (engine.current) engine.current.setFace(face)
  }, [face])

  React.useEffect(() => {
    if (open < 0) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeBoard()
      if (e.key === "ArrowRight") step(1)
      if (e.key === "ArrowLeft") step(-1)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  /* the hand walks the expression row left to right; the big agent changes with it */
  React.useEffect(() => {
    if (open < 0 || reduced) return
    let i = -1
    const id = window.setInterval(() => {
      if (Date.now() < faceHold.current) return
      i = i + 1 > STATES.length - 1 ? -1 : i + 1
      setFace(i)
    }, 2600)
    return () => window.clearInterval(id)
  }, [open, reduced])
  const pickFace = (s: number) => {
    faceHold.current = Date.now() + 9000
    setFace(s)
  }

  const ca = AGENTS[center]
  const oa = open >= 0 ? AGENTS[open] : null
  const tone = (a: Agent) => ({ "--ac": a.c, "--at": a.d }) as React.CSSProperties

  return (
    <div className="ab-runway" ref={runwayRef} style={{ ["--n" as string]: N, ["--stage-h" as string]: height }}>
      <div className="ab-stagewrap">
        <div className="ab-stage" ref={stageRef} style={tone(oa || ca)} data-board={oa ? "" : undefined}>
          {AGENTS.map((a, i) => (
            <span key={a.id} className="ab-glow" aria-hidden="true" data-on={i === (oa ? open : center) ? "" : undefined} style={{ ["--ac" as string]: a.c }} />
          ))}
          <div className="ab-ghostwrap" aria-hidden="true" data-board={oa ? "" : undefined}>
            <span className="ab-ghost" key={oa ? oa.id : "crew"} style={{ ["--len" as string]: oa ? oa.word.length : 14 }}>
              {oa ? oa.word : "THE AGENT CREW"}
            </span>
          </div>
          <canvas ref={canvasRef} className="ab-crewcanvas" aria-label={"The Abenor crew. " + ca.name + ", the " + ca.role.toLowerCase() + ", is in front."} role="img" />
          {!ok3d && <p className="ab-no3d">This browser can't draw the 3D crew.</p>}

          <div className="ab-lineup" data-away={oa && !closing ? "" : undefined} aria-hidden={oa ? true : undefined}>
            <div className="ab-reftop">
              <h1 className="ab-agents" id="ab-hero-title">
                Agents
              </h1>
              <span className="ab-pilltag ab-outline">Abenor · crew of {N}</span>
              <p className="ab-reftag">We build the AI agents your team will love working with.</p>
              <span className="ab-ai" aria-hidden="true">
                AI
              </span>
            </div>
            <div className="ab-crewframe" />
            <div className="ab-refbottom">
              <p className="ab-refline" key={ca.id}>
                <b style={{ color: ca.d }}>{ca.name}</b>
                <span>{ca.role}</span>
                <span className="ab-refdot" aria-hidden="true" />
                <span>{ca.lines[2]}</span>
              </p>
              <Button onClick={() => openBoard(center)} arrow className="ab-capbtn">
                Open {ca.name}'s board
              </Button>
            </div>
            <div className="ab-hint">
              <span className="ab-hintart" aria-hidden="true">
                <span className="ab-hintline" />
                <PointHand className="ab-hintpoint" />
              </span>
              <span className="ab-hinttext">Scroll or drag to walk the crew</span>
              <span className="ab-arrows">
                <button type="button" className="ab-round" aria-label="Previous agent" onClick={() => scrollToAgent(nextIndex(center, N, -1))} tabIndex={oa ? -1 : 0}>
                  <Icon d="prev" size={16} />
                </button>
                <button type="button" className="ab-round" aria-label="Next agent" onClick={() => scrollToAgent(nextIndex(center, N, 1))} tabIndex={oa ? -1 : 0}>
                  <Icon d="next" size={16} />
                </button>
              </span>
            </div>
          </div>

          {oa && (
            <div className="ab-board" data-out={closing ? "" : undefined} role="dialog" aria-label={oa.name + ", " + oa.role}>
              <div className="ab-boardbar">
                <button type="button" className="ab-btn ab-btn-line ab-back" onClick={closeBoard} autoFocus>
                  <Icon d="prev" size={15} />
                  <span>All agents</span>
                </button>
                <span className="ab-pilltag">
                  <Bud />
                  Agent {String(open + 1).padStart(2, "0")} of {String(N).padStart(2, "0")}
                </span>
                <span className="ab-arrows">
                  <button type="button" className="ab-round" aria-label="Previous agent's board" onClick={() => step(-1)}>
                    <Icon d="prev" size={16} />
                  </button>
                  <button type="button" className="ab-round" aria-label="Next agent's board" onClick={() => step(1)}>
                    <Icon d="next" size={16} />
                  </button>
                </span>
              </div>
              <div className="ab-boardmain" key={oa.id}>
                <div className="ab-who">
                  <p className="ab-caprole">{oa.role}</p>
                  <h3 className="ab-name">{oa.name}</h3>
                  <p className="ab-blurb">{oa.blurb}</p>
                  <ul className="ab-does" aria-label="What it does">
                    {oa.does.map((d) => (
                      <li key={d}>
                        <Icon d="check" size={13} stroke={2} />
                        {d}
                      </li>
                    ))}
                  </ul>
                  <Button variant="line" onClick={() => start()} arrow className="ab-hire">
                    Hire {oa.name}
                  </Button>
                </div>
                <div className="ab-boardhole">
                  <div className="ab-holefig" />
                  <p className="ab-says" key={"s" + face} aria-live="polite">
                    <b>{face < 0 ? "Hello" : STATES[face].label}</b>
                    {face < 0 ? "I'm " + oa.name + ". Here's what I'm up to." : oa.lines[face]}
                  </p>
                </div>
                <div className="ab-work">
                  <div className="ab-card ab-panel">
                    <p className="ab-label">
                      Running now <span className="ab-live" />
                    </p>
                    <ul className="ab-runs">
                      {oa.runs.map((r) => (
                        <li key={r.t} className={"ab-run ab-run-" + r.s}>
                          <span className="ab-runstate">{r.s === "done" ? "Done" : r.s === "run" ? "Running" : "Queued"}</span>
                          <span className="ab-runt">{r.t}</span>
                          <span className="ab-runat">{r.at}</span>
                          {r.s === "run" && <span className="ab-runbar" aria-hidden="true" />}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="ab-card ab-panel">
                    <p className="ab-label">Subagents</p>
                    <ul className="ab-subs">
                      {oa.subs.map(([n, j]) => (
                        <li key={n}>
                          <span className="ab-subicon">
                            <Bud />
                          </span>
                          <b>{n}</b>
                          <span>{j}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
              <div className="ab-states">
                <span className="ab-ghost ab-ghost-row" aria-hidden="true">
                  Expression state
                </span>
                <div className="ab-staterow" role="group" aria-label={oa.name + "'s expression states"} style={{ ["--hand" as string]: face }}>
                  {STATES.map((s, si) => (
                    <button key={s.id} type="button" className="ab-state" aria-pressed={face === si} onClick={() => pickFace(si)}>
                      <span className="ab-statefig" />
                      <span className="ab-statelabel">{s.label}</span>
                    </button>
                  ))}
                  <span className="ab-statehand" data-off={face < 0 ? "" : undefined} aria-hidden="true">
                    <PointHand />
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ---------- how a crew is built ---------- */

function How() {
  const ref = React.useRef(null as HTMLElement | null)
  const view = useInView(ref, "0px 0px -20% 0px")
  const steps = [
    { n: "01", t: "Brief", p: "Tell us the job in plain words. Scout and Scribe draft the plan with you, in one call.", a: [0, 1] },
    { n: "02", t: "Build", p: "We assemble your crew, connect it to your tools and test it on a week of your real work.", a: [4, 3] },
    { n: "03", t: "Babysit", p: "Keeper watches every run, and Relay tells you what happened in plain English.", a: [2, 5] },
  ]
  return (
    <section className="ab-section" data-sec="how" aria-labelledby="ab-how-title" ref={ref}>
      <div className="ab-wrap">
        <Eyebrow>How it works</Eyebrow>
        <Title text={"From brief to done,\nkindly and on the record."} className="ab-rise" id="ab-how-title" />
        <div className="ab-pencil" data-on={view.seen ? "" : undefined} aria-hidden="true">
          <svg className="ab-pencilline" viewBox="0 0 1000 40" preserveAspectRatio="none">
            <path d="M4 22 C 120 8, 230 34, 340 20 S 560 6, 680 22 S 880 34, 990 18" pathLength={1} />
          </svg>
          <span className="ab-pencilhand">
            <PencilHand />
          </span>
        </div>
        <ol className="ab-steps">
          {steps.map((s, i) => (
            <li key={s.n} className="ab-stepcard ab-rise" style={{ transitionDelay: 0.15 * i + "s" }}>
              <p className="ab-stepn">{s.n}</p>
              <h3>{s.t}</h3>
              <p>{s.p}</p>
              <p className="ab-stepwho">
                {s.a.map((ai) => (
                  <span key={ai} style={{ ["--ac" as string]: AGENTS[ai].c }}>
                    {AGENTS[ai].name}
                  </span>
                ))}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

/** The crew popping up from the bottom of the sign-up card. */
function PeekScene() {
  const { reduced } = React.useContext(BrandCtx)
  const host = React.useRef(null as HTMLDivElement | null)
  const canvas = React.useRef(null as HTMLCanvasElement | null)
  React.useEffect(() => {
    const c = canvas.current
    const h = host.current
    if (!c || !h) return
    let stop: (() => void) | null = null
    try {
      stop = createPeek(c, h, reduced)
    } catch {
      stop = null
    }
    return () => {
      if (stop) stop()
    }
  }, [reduced])
  return (
    <div className="ab-peek" ref={host} aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  )
}

/* ---------- the page ---------- */

const DEFAULT_FONT = "https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..100,600..900&family=Inter:wght@400;500;600&family=Newsreader:opsz,wght@6..72,300;6..72,400;6..72,500&display=swap"

export default function AbenorAgentCrewTemplate({ height = "calc(100svh - 64px)", email = "hello@abenor.ai", fontHref = DEFAULT_FONT, onGetStarted, className }: AbenorAgentCrewTemplateProps) {
  const reduced = useReducedMotion()
  const root = React.useRef(null as HTMLDivElement | null)
  const input = React.useRef(null as HTMLInputElement | null)
  const brand = "Abenor"

  const go = React.useCallback(
    (id: string) => {
      const el = root.current && (root.current.querySelector('[data-sec="' + id + '"]') as HTMLElement | null)
      if (!el) return
      const top = el.getBoundingClientRect().top + window.scrollY - (id === "top" ? 120 : 72)
      window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" })
    },
    [reduced],
  )
  const start = React.useCallback(() => {
    go("start")
    window.setTimeout(() => input.current && input.current.focus({ preventScroll: true }), reduced ? 0 : 650)
  }, [go, reduced])
  const sales = React.useCallback(() => {
    window.location.href = "mailto:" + email
  }, [email])

  React.useEffect(() => {
    const el = root.current
    if (!el || typeof IntersectionObserver !== "function") return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) {
            e.target.setAttribute("data-in", "")
            io.unobserve(e.target)
          }
      },
      { rootMargin: "0px 0px -8% 0px" },
    )
    el.querySelectorAll(".ab-rise").forEach((n) => io.observe(n))
    el.setAttribute("data-ready", "")
    return () => io.disconnect()
  }, [])

  const brandEnv = React.useMemo(() => ({ brand, logos: LOGOS, start, sales, go, reduced }), [start, sales, go, reduced])
  const vars = {
    "--ab-paper": "#f8f7f3",
    "--ab-soft": "#efeee8",
    "--ab-card": "#ffffff",
    "--ab-ink": "#1b1c19",
    "--ab-muted": "#62645d",
    "--ab-rule": "rgba(27,28,25,.1)",
    "--ab-button": "#1b1c19",
    "--ab-button-ink": "#fbfbf8",
    "--ab-good": "#2f7d55",
    "--ab-warn": "#b4691d",
    "--ab-hand": "#2f7d55",
    "--ab-lime": "#b8e04a",
    "--ab-brand": "#21a35a",
  } as React.CSSProperties

  return (
    <BrandCtx.Provider value={brandEnv}>
      <div ref={root} className={"ab-root" + (className ? " " + className : "")} data-theme="light" data-reduced={reduced ? "" : undefined} style={vars}>
        {fontHref && <link rel="stylesheet" href={fontHref} />}
        <style>{CSS}</style>
        <Nav brand={brand} items={NAV} login={{ label: "Log in" }} cta="Start a crew plan" />
        <main>
          <section className="ab-hero ab-crewhero" data-sec="top" aria-labelledby="ab-hero-title">
            <Crew height={height} />
          </section>
          <LogoStrip logos={LOGOS} label="Teams working with the crew" />
          <How />
          <Security data={{ eyebrow: "Safety", title: "Helpful by default,\ncareful by design.", text: "Every crew ships with Keeper, the guardian agent, and the controls your security team will ask about." }} />
          <Pricing data={{ eyebrow: "Pricing", title: "Hire by the run.\nNo surprises.", trust: "Crews at work in 1,200+ teams" }} logos={LOGOS} />
          <Testimonials data={{ eyebrow: "From the teams", title: "Less busywork,\nmore of the good kind." }} />
          <Faq data={{ eyebrow: "Questions", title: "You have questions.\nThe crew has answers." }} />
          <Cta data={{ title: "Tell us one job\nthat eats your week.", text: "We'll come back within two days with a crew plan: which agents, which tools, and what a person still signs off.", button: "Get my crew plan", morning: "Good morning, Priya", waiting: WAITING }} onGetStarted={onGetStarted} inputRef={input} />
        </main>
        <Footer data={{ tagline: "Good agents, kindly made. Abenor builds and runs AI agent crews for teams that want help, not hype." }} brand={brand} />
      </div>
    </BrandCtx.Provider>
  )
}

/* ---------- styles: the house system, re-themed, plus the crew ---------- */

const CSS =
  ".ab-root{--ab-serif:\"Newsreader\",\"Iowan Old Style\",\"Palatino Linotype\",Palatino,\"Book Antiqua\",Georgia,serif;--ab-sans:\"Inter\",\"Inter Variable\",ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif;--ab-radius:18px;--ab-shadow:0 1px 2px rgba(20,24,20,.06),0 18px 40px -18px rgba(20,30,40,.28);--ab-shadow-lg:0 2px 4px rgba(20,24,20,.06),0 40px 80px -30px rgba(18,30,44,.42);--ab-ease:cubic-bezier(.22,1,.36,1);position:relative;min-height:var(--ab-h);background:var(--ab-paper);color:var(--ab-ink);font-family:var(--ab-sans);font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;overflow-x:clip;isolation:isolate;color-scheme:light;text-align:left}" +
  ".ab-root[data-theme=\"dark\"]{--ab-shadow:0 1px 2px rgba(0,0,0,.4),0 18px 40px -18px rgba(0,0,0,.7);--ab-shadow-lg:0 2px 4px rgba(0,0,0,.4),0 40px 80px -30px rgba(0,0,0,.85);color-scheme:dark}" +
  ".ab-root :where(*,*::before,*::after){box-sizing:border-box}" +
  ".ab-root :where(svg,canvas,img){display:block;max-width:none;flex-shrink:0}" +
  ".ab-root :where(h1,h2,h3,p,ul,ol,figure,blockquote){margin:0;padding:0}" +
  ".ab-root :where(ul,ol){list-style:none}" +
  ".ab-root :where(a){color:inherit;text-decoration:none}" +
  ".ab-root :where(button,input){font:inherit;color:inherit;letter-spacing:inherit;margin:0}" +
  ".ab-root :where(button){background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:inherit}" +
  ".ab-root :where(button,a,input,[tabindex]):focus-visible{outline:2px solid var(--ab-ink);outline-offset:3px;border-radius:10px}" +
  ".ab-root :where(kbd){font:inherit}" +
  ".ab-visually-hidden{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
  ".ab-wrap{width:100%;max-width:1220px;margin:0 auto;padding:0 28px}" +
  ".ab-section{padding:clamp(80px,11vw,150px) 0 0}" +
  ".ab-center{text-align:center;display:flex;flex-direction:column;align-items:center}" +
  ".ab-title{font-family:var(--ab-serif);font-weight:400;font-size:clamp(34px,4.3vw,56px);line-height:1.04;letter-spacing:-.022em;text-wrap:balance;font-optical-sizing:auto}" +
  ".ab-title-a{display:block;color:var(--ab-ink)}" +
  ".ab-title-b{display:block;color:color-mix(in srgb,var(--ab-ink) 52%,var(--ab-paper))}" +
  ".ab-eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--ab-muted);margin-bottom:18px}" +
  ".ab-eyebrow .ab-bud{color:var(--ab-ink)}" +
  ".ab-sub{color:var(--ab-muted);font-size:16px;max-width:520px;margin-top:18px}" +
  ".ab-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:42px;padding:0 18px;border-radius:999px;font-size:14px;font-weight:500;letter-spacing:-.005em;white-space:nowrap;transition:transform .25s var(--ab-ease),background-color .2s,box-shadow .25s var(--ab-ease),opacity .2s}" +
  ".ab-btn-solid{background:var(--ab-button);color:var(--ab-button-ink);box-shadow:0 1px 0 rgba(255,255,255,.12) inset,0 8px 18px -10px rgba(0,0,0,.6)}" +
  ".ab-btn-solid:hover{transform:translateY(-1px);box-shadow:0 1px 0 rgba(255,255,255,.12) inset,0 14px 24px -12px rgba(0,0,0,.6)}" +
  ".ab-btn-solid:active{transform:translateY(0) scale(.98)}" +
  ".ab-btn-ghost{color:var(--ab-ink);padding:0 12px}" +
  ".ab-btn-ghost:hover{background:color-mix(in srgb,var(--ab-ink) 6%,transparent)}" +
  ".ab-btn-line{background:var(--ab-card);border:1px solid var(--ab-rule);color:var(--ab-ink)}" +
  ".ab-btn-line:hover{border-color:color-mix(in srgb,var(--ab-ink) 30%,transparent)}" +
  ".ab-btn:disabled{opacity:.6;cursor:progress}" +
  ".ab-btn-arrow{transition:transform .25s var(--ab-ease)}" +
  ".ab-btn:hover .ab-btn-arrow{transform:translateX(3px)}" +
  ".ab-wide{width:100%}" +
  ".ab-nav{position:sticky;top:0;z-index:40;transition:background-color .3s,box-shadow .3s,backdrop-filter .3s}" +
  ".ab-nav[data-scrolled]{background:color-mix(in srgb,var(--ab-paper) 82%,transparent);backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);box-shadow:0 1px 0 var(--ab-rule)}" +
  ".ab-nav-row{display:flex;align-items:center;gap:24px;height:68px}" +
  ".ab-brand{display:inline-flex;align-items:center;gap:9px;font-weight:600;font-size:17px;letter-spacing:-.02em}" +
  ".ab-nav-links{display:flex;align-items:center;gap:4px;margin:0 auto;padding-right:40px}" +
  ".ab-nav-item{position:relative}" +
  ".ab-nav-link{display:inline-flex;align-items:center;gap:4px;height:36px;padding:0 12px;border-radius:999px;font-size:14px;color:var(--ab-muted);transition:color .2s,background-color .2s}" +
  ".ab-nav-link:hover,.ab-nav-link[aria-expanded=\"true\"]{color:var(--ab-ink);background:color-mix(in srgb,var(--ab-ink) 5%,transparent)}" +
  ".ab-chev{transition:transform .25s var(--ab-ease)}" +
  ".ab-nav-link[aria-expanded=\"true\"] .ab-chev{transform:rotate(180deg)}" +
  ".ab-menu{position:absolute;top:calc(100% + 10px);left:-12px;display:grid;grid-template-columns:300px 210px;gap:8px;padding:8px;border-radius:18px;background:var(--ab-card);box-shadow:var(--ab-shadow-lg),0 0 0 1px var(--ab-rule);opacity:0;visibility:hidden;transform:translateY(-6px) scale(.98);transform-origin:20% 0;transition:opacity .18s,transform .22s var(--ab-ease),visibility 0s .22s}" +
  ".ab-menu[data-open]{opacity:1;visibility:visible;transform:none;transition:opacity .2s,transform .3s var(--ab-ease)}" +
  ".ab-menu::before{content:\"\";position:absolute;left:0;right:0;top:-12px;height:12px}" +
  ".ab-menu-list{display:flex;flex-direction:column}" +
  ".ab-menu-link{display:flex;flex-direction:column;gap:2px;padding:10px 12px;border-radius:12px;transition:background-color .15s}" +
  ".ab-menu-link:hover,.ab-menu-link:focus-visible{background:var(--ab-soft)}" +
  ".ab-menu-link b{font-weight:500;font-size:14px}" +
  ".ab-menu-link span{font-size:12.5px;color:var(--ab-muted)}" +
  ".ab-menu-feature{display:flex;flex-direction:column;gap:3px;padding:8px;border-radius:12px;background:var(--ab-soft);font-size:12.5px;color:var(--ab-muted)}" +
  ".ab-menu-feature b{font-size:13.5px;font-weight:500;color:var(--ab-ink);margin-top:6px}" +
  ".ab-menu-art{position:relative;display:block;height:118px;border-radius:9px;overflow:hidden}" +
  ".ab-nav-actions{display:flex;align-items:center;gap:8px;margin-left:auto}" +
  ".ab-nav-cta{height:38px}" +
  ".ab-burger{display:none;width:40px;height:40px;align-items:center;justify-content:center;border-radius:12px}" +
  ".ab-sheet{display:none}" +
  ".ab-hero{position:relative;display:flex;align-items:center;padding:clamp(20px,3vw,40px) 0 clamp(20px,3vw,32px)}" +
  ".ab-avatar{display:inline-flex;align-items:center;justify-content:center;border-radius:50%;flex:none;font-weight:600;letter-spacing:.02em}" +
  ".ab-root[data-theme=\"dark\"] .ab-avatar:not(.ab-avatar-brand){filter:brightness(.82) saturate(1.2)}" +
  ".ab-avatar-brand{border-radius:30%;overflow:hidden}" +
  ".ab-logos{margin-top:clamp(8px,2vw,24px);overflow:hidden;-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}" +
  ".ab-logos-track{display:flex;gap:56px;width:max-content;animation:ab-marquee 46s linear infinite;padding:6px 0}" +
  ".ab-logos:hover .ab-logos-track{animation-play-state:paused}" +
  ".ab-logo{display:inline-flex;align-items:center;gap:8px;font-weight:600;font-size:15px;letter-spacing:-.02em;color:color-mix(in srgb,var(--ab-ink) 62%,var(--ab-paper));white-space:nowrap}" +
  ".ab-card{background:var(--ab-card);border-radius:16px;box-shadow:var(--ab-shadow-lg),0 0 0 1px color-mix(in srgb,var(--ab-rule) 60%,transparent)}" +
  ".ab-agents{display:flex;flex-direction:column;gap:6px}" +
  ".ab-band{background:var(--ab-soft);padding-bottom:clamp(64px,9vw,120px);margin-top:clamp(80px,11vw,150px)}" +
  ".ab-sec-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;width:100%;margin-top:clamp(36px,5vw,56px);text-align:left}" +
  ".ab-sec{padding:22px;border-radius:18px;background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule);display:flex;flex-direction:column;transition:transform .35s var(--ab-ease),box-shadow .35s var(--ab-ease)}" +
  ".ab-sec:hover{transform:translateY(-3px);box-shadow:var(--ab-shadow),0 0 0 1px var(--ab-rule)}" +
  ".ab-sec-icon{width:36px;height:36px;border-radius:11px;display:inline-flex;align-items:center;justify-content:center;background:var(--ab-soft);margin-bottom:44px}" +
  ".ab-sec h3{font-size:14.5px;font-weight:600;letter-spacing:-.01em}" +
  ".ab-sec p{font-size:13.5px;color:var(--ab-muted);margin-top:6px}" +
  ".ab-price-controls{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:16px 28px;margin-top:30px}" +
  ".ab-toggle{display:inline-flex;padding:3px;border-radius:999px;background:var(--ab-soft);box-shadow:0 0 0 1px var(--ab-rule)}" +
  ".ab-toggle button{height:34px;padding:0 16px;border-radius:999px;font-size:13.5px;color:var(--ab-muted);display:inline-flex;align-items:center;gap:6px;transition:background-color .25s,color .2s,box-shadow .25s}" +
  ".ab-toggle button[aria-checked=\"true\"]{background:var(--ab-card);color:var(--ab-ink);box-shadow:0 1px 3px rgba(0,0,0,.1)}" +
  ".ab-toggle em{font-style:normal;font-size:11px;color:var(--ab-good);font-weight:500}" +
  ".ab-volume{display:flex;align-items:center;gap:14px;font-size:13px;color:var(--ab-muted)}" +
  ".ab-volume b{color:var(--ab-ink);font-weight:600;font-variant-numeric:tabular-nums;display:inline-block;min-width:52px;text-align:left;margin-left:4px}" +
  ".ab-volume input{-webkit-appearance:none;appearance:none;width:200px;height:4px;border-radius:2px;background:linear-gradient(90deg,var(--ab-ink) var(--p),color-mix(in srgb,var(--ab-ink) 15%,transparent) var(--p));cursor:pointer}" +
  ".ab-volume input::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;border-radius:50%;background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule),0 2px 6px rgba(0,0,0,.2)}" +
  ".ab-volume input::-moz-range-thumb{width:18px;height:18px;border:0;border-radius:50%;background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule),0 2px 6px rgba(0,0,0,.2)}" +
  ".ab-tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;width:100%;margin-top:36px;text-align:left}" +
  ".ab-tier{position:relative;border-radius:20px;background:var(--ab-soft);box-shadow:0 0 0 1px var(--ab-rule);overflow:hidden;transition:opacity .3s}" +
  ".ab-tier[data-dim]{opacity:.55}" +
  ".ab-tier[data-featured]{background:var(--ab-card);box-shadow:var(--ab-shadow),0 0 0 1px var(--ab-rule)}" +
  ".ab-tier-art{position:absolute;top:0;right:0;bottom:0;width:46%;-webkit-mask-image:linear-gradient(90deg,transparent,#000 70%);mask-image:linear-gradient(90deg,transparent,#000 70%);opacity:.9}" +
  ".ab-tier-body{position:relative;display:flex;flex-direction:column;height:100%;padding:26px}" +
  ".ab-tier-name{display:flex;align-items:center;justify-content:space-between;font-weight:600;font-size:14.5px}" +
  ".ab-flag{font-size:11px;font-weight:500;height:22px;display:inline-flex;align-items:center;padding:0 9px;border-radius:999px;background:var(--ab-button);color:var(--ab-button-ink)}" +
  ".ab-tier-price{display:flex;align-items:baseline;gap:6px;margin-top:20px;min-height:52px}" +
  ".ab-tier-price b{font-family:var(--ab-serif);font-weight:400;font-size:46px;line-height:1;letter-spacing:-.025em;font-variant-numeric:tabular-nums}" +
  ".ab-tier-price span{font-size:12.5px;color:var(--ab-muted)}" +
  ".ab-tier-text{font-size:13.5px;color:var(--ab-muted);margin-top:12px;max-width:260px;min-height:42px}" +
  ".ab-tier-warn{font-size:12px;color:var(--ab-warn);margin-top:8px}" +
  ".ab-tier-inc{font-size:12px;font-weight:600;margin-top:22px}" +
  ".ab-tier ul{display:flex;flex-direction:column;gap:9px;margin:12px 0 28px;font-size:13.5px}" +
  ".ab-tier li{display:flex;align-items:center;gap:9px}" +
  ".ab-tier li svg{color:var(--ab-good);flex:none}" +
  ".ab-tier .ab-btn{margin-top:auto}" +
  ".ab-trust{margin-top:44px;display:flex;flex-direction:column;align-items:center;gap:18px}" +
  ".ab-trust p{font-size:13px;color:var(--ab-muted)}" +
  ".ab-trust div{display:flex;flex-wrap:wrap;justify-content:center;gap:16px 44px}" +
  ".ab-round{width:44px;height:44px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 1px var(--ab-rule);background:var(--ab-card);transition:transform .2s var(--ab-ease),box-shadow .2s}" +
  ".ab-round:hover{box-shadow:0 0 0 1px color-mix(in srgb,var(--ab-ink) 30%,transparent)}" +
  ".ab-round:active{transform:scale(.94)}" +
  ".ab-wall{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:clamp(32px,4vw,52px);height:720px;overflow:hidden;-webkit-mask-image:linear-gradient(180deg,transparent,#000 10%,#000 86%,transparent);mask-image:linear-gradient(180deg,transparent,#000 10%,#000 86%,transparent)}" +
  ".ab-wall-col{overflow:hidden}" +
  ".ab-wall-track{display:flex;flex-direction:column;gap:14px;animation:ab-up linear infinite}" +
  ".ab-wall-col[data-c=\"1\"] .ab-wall-track{animation-direction:reverse}" +
  ".ab-wall:hover .ab-wall-track,.ab-wall:focus-within .ab-wall-track{animation-play-state:paused}" +
  ".ab-quote{padding:22px;border-radius:18px;background:var(--ab-soft);display:flex;flex-direction:column;gap:16px;transition:background-color .25s,box-shadow .25s}" +
  ".ab-quote:hover{background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule),var(--ab-shadow)}" +
  ".ab-quote .ab-logo{font-size:13px}" +
  ".ab-quote blockquote{font-size:15px;line-height:1.5;letter-spacing:-.005em}" +
  ".ab-quote figcaption{display:flex;align-items:center;gap:10px;font-size:12px;color:var(--ab-muted)}" +
  ".ab-quote figcaption span{display:flex;flex-direction:column}" +
  ".ab-quote figcaption b{color:var(--ab-ink);font-weight:600}" +
  ".ab-faq{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:clamp(32px,4vw,52px);align-items:start}" +
  ".ab-faq-col{border-radius:20px;background:var(--ab-soft);padding:6px 22px}" +
  ".ab-qa+.ab-qa{border-top:1px solid var(--ab-rule)}" +
  ".ab-qa button{display:flex;align-items:center;justify-content:space-between;gap:16px;width:100%;padding:20px 0;font-size:14.5px;font-weight:500;text-align:left}" +
  ".ab-qa-icon{width:28px;height:28px;border-radius:50%;flex:none;display:inline-flex;align-items:center;justify-content:center;background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule);transition:transform .35s var(--ab-ease),background-color .2s,color .2s}" +
  ".ab-qa[data-open] .ab-qa-icon{transform:rotate(45deg);background:var(--ab-button);color:var(--ab-button-ink);box-shadow:none}" +
  ".ab-qa-a{display:grid;grid-template-rows:0fr;transition:grid-template-rows .4s var(--ab-ease)}" +
  ".ab-qa[data-open] .ab-qa-a{grid-template-rows:1fr}" +
  ".ab-qa-a>div{overflow:hidden}" +
  ".ab-qa-a p{padding:0 44px 20px 0;color:var(--ab-muted);font-size:14px;opacity:0;transform:translateY(-4px);transition:opacity .3s,transform .4s var(--ab-ease)}" +
  ".ab-qa[data-open] .ab-qa-a p{opacity:1;transform:none}" +
  ".ab-cta-sec{padding-bottom:clamp(80px,10vw,130px)}" +
  ".ab-cta{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:10px;padding:10px;border-radius:26px;background:var(--ab-soft)}" +
  ".ab-cta-copy{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:clamp(24px,4vw,56px)}" +
  ".ab-form{display:flex;gap:8px;margin-top:28px;width:100%;max-width:440px;padding:5px;border-radius:999px;background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule)}" +
  ".ab-form:focus-within{box-shadow:0 0 0 1px color-mix(in srgb,var(--ab-ink) 40%,transparent),var(--ab-shadow)}" +
  ".ab-form input{flex:1;min-width:0;border:0;background:transparent;outline:none;padding:0 14px;font-size:14px}" +
  ".ab-form input::placeholder{color:var(--ab-muted)}" +
  ".ab-form input[aria-invalid]{color:#c0453a}" +
  ".ab-form-msg{min-height:20px;margin-top:10px;font-size:12.5px;color:#c0453a;opacity:0;transition:opacity .2s}" +
  ".ab-form-msg[data-show]{opacity:1}" +
  ".ab-done{display:flex;align-items:center;gap:10px;margin-top:28px;font-size:14px;animation:ab-pop .5s var(--ab-ease)}" +
  ".ab-done span{width:30px;height:30px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:var(--ab-good);color:#fff}" +
  ".ab-cta-art{position:relative;min-height:440px;border-radius:20px;overflow:hidden;display:flex;align-items:center;justify-content:center;padding:28px}" +
  ".ab-morning{position:relative;width:100%;max-width:360px;padding:18px;display:flex;flex-direction:column;gap:12px;font-size:12.5px}" +
  ".ab-morning-head{display:flex;align-items:center;gap:8px;font-family:var(--ab-serif);font-size:22px;letter-spacing:-.015em}" +
  ".ab-morning-head svg{color:var(--ab-warn)}" +
  ".ab-morning-sub{color:var(--ab-muted);font-size:12px;margin-top:-6px}" +
  ".ab-morning-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}" +
  ".ab-morning-stats span{display:flex;flex-direction:column;padding:10px;border-radius:10px;background:var(--ab-soft);font-size:11px;color:var(--ab-muted)}" +
  ".ab-morning-stats b{font-family:var(--ab-serif);font-weight:400;font-size:24px;line-height:1.1;color:var(--ab-ink)}" +
  ".ab-morning-row{display:flex;align-items:center;gap:10px}" +
  ".ab-morning-row>span:not(.ab-avatar){display:flex;flex-direction:column;flex:1;font-size:11.5px;color:var(--ab-muted)}" +
  ".ab-morning-row b{color:var(--ab-ink);font-weight:500;font-size:12.5px}" +
  ".ab-morning-row i{font-style:normal;font-size:10.5px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--ab-hand) 12%,transparent);color:var(--ab-hand)}" +
  ".ab-footer{background:var(--ab-soft);padding:clamp(48px,6vw,72px) 0 28px}" +
  ".ab-foot-top{display:grid;grid-template-columns:1.6fr repeat(4,1fr);gap:28px}" +
  ".ab-foot-brand p{margin-top:14px;font-size:13.5px;color:var(--ab-muted);max-width:260px}" +
  ".ab-socials{display:flex;gap:6px;margin-top:20px}" +
  ".ab-socials a{width:34px;height:34px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;color:var(--ab-muted);transition:color .2s,background-color .2s}" +
  ".ab-socials a:hover{color:var(--ab-ink);background:color-mix(in srgb,var(--ab-ink) 6%,transparent)}" +
  ".ab-foot-col{display:flex;flex-direction:column;gap:10px;font-size:13.5px}" +
  ".ab-foot-col p{font-weight:600;margin-bottom:4px}" +
  ".ab-foot-col a{color:var(--ab-muted);transition:color .2s;align-self:flex-start}" +
  ".ab-foot-col a:hover{color:var(--ab-ink)}" +
  ".ab-foot-bottom{display:flex;justify-content:space-between;align-items:center;gap:16px;margin-top:56px;padding-top:22px;border-top:1px solid var(--ab-rule);font-size:12.5px;color:var(--ab-muted)}" +
  ".ab-status{display:inline-flex;align-items:center;gap:8px}" +
  ".ab-status i{width:7px;height:7px;border-radius:50%;background:var(--ab-good);box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-good) 22%,transparent);animation:ab-pulse 2.4s infinite}" +
  ".ab-rise{transition:opacity .9s var(--ab-ease),transform 1s var(--ab-ease)}" +
  ".ab-root[data-ready] .ab-rise:not([data-in]){opacity:0;transform:translateY(22px)}" +
  ".ab-hero .ab-rise:nth-child(2){transition-delay:.06s}" +
  ".ab-hero .ab-rise:nth-child(3){transition-delay:.12s}" +
  ".ab-hero .ab-rise:nth-child(4){transition-delay:.18s}" +
  ".ab-hero .ab-rise:nth-child(5){transition-delay:.24s}" +
  ".ab-ways .ab-rise:nth-child(2),.ab-sec-grid .ab-rise:nth-child(2),.ab-tiers .ab-rise:nth-child(2),.ab-faq .ab-rise:nth-child(2){transition-delay:.08s}" +
  ".ab-ways .ab-rise:nth-child(3),.ab-sec-grid .ab-rise:nth-child(3),.ab-tiers .ab-rise:nth-child(3){transition-delay:.16s}" +
  ".ab-sec-grid .ab-rise:nth-child(4){transition-delay:.24s}" +
  "@keyframes ab-pulse{0%,100%{opacity:1}50%{opacity:.35}}" +
  "@keyframes ab-arrive{from{opacity:0;transform:translateY(-10px);background:color-mix(in srgb,var(--ab-good) 12%,transparent)}to{opacity:1;transform:none}}" +
  "@keyframes ab-shimmer{from{background-position:200% 0}to{background-position:-200% 0}}" +
  "@keyframes ab-blink{50%{opacity:0}}" +
  "@keyframes ab-dots{0%{content:\"\"}25%{content:\".\"}50%{content:\"..\"}75%{content:\"...\"}}" +
  "@keyframes ab-pop{from{opacity:0;transform:translateY(6px) scale(.96)}to{opacity:1;transform:none}}" +
  "@keyframes ab-fade{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}" +
  "@keyframes ab-rise-in{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}" +
  "@keyframes ab-marquee{to{transform:translateX(-50%)}}" +
  "@keyframes ab-up{to{transform:translateY(calc(-50% - 7px))}}" +
  "@keyframes ab-progress{to{transform:scaleX(1)}}" +
  "@keyframes ab-draw{to{stroke-dashoffset:0}}" +
  "@media (max-width:1080px){.ab-nav-links,.ab-login{display:none}.ab-burger{display:inline-flex}.ab-sheet{display:block;position:absolute;left:0;right:0;top:100%;max-height:0;overflow:hidden;background:var(--ab-paper);box-shadow:0 1px 0 var(--ab-rule);transition:max-height .45s var(--ab-ease),visibility 0s .45s;visibility:hidden}.ab-sheet[data-open]{max-height:calc(100svh - 68px);overflow-y:auto;visibility:visible;transition:max-height .45s var(--ab-ease)}.ab-sheet .ab-wrap{display:flex;flex-direction:column;gap:6px;padding-top:10px;padding-bottom:24px}.ab-sheet-group{display:flex;flex-direction:column;padding:8px 0;border-bottom:1px solid var(--ab-rule)}.ab-sheet-group a{padding:9px 0;font-size:15px}.ab-sheet-head{font-size:12px;color:var(--ab-muted);padding:6px 0 2px}.ab-sheet-top{font-size:17px !important;font-weight:500}.ab-sheet-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}.ab-sec-grid{grid-template-columns:1fr 1fr}.ab-tiers{grid-template-columns:1fr;max-width:520px}.ab-cta{grid-template-columns:1fr}.ab-foot-top{grid-template-columns:1fr 1fr}.ab-foot-brand{grid-column:1/-1}}" +
  "@media (max-width:720px){.ab-wrap{padding:0 18px}.ab-nav-cta{display:none}.ab-sec-grid{grid-template-columns:1fr}.ab-wall{grid-template-columns:1fr;height:620px}.ab-wall-col[data-c=\"1\"],.ab-wall-col[data-c=\"2\"]{display:none}.ab-faq{grid-template-columns:1fr}.ab-form{flex-direction:column;border-radius:18px}.ab-form .ab-btn{width:100%}.ab-form input{height:44px}.ab-cta-art{min-height:420px;padding:18px}.ab-foot-bottom{flex-direction:column;align-items:flex-start}.ab-volume input{width:150px}}" +
  "@media (prefers-reduced-motion:reduce){.ab-root *,.ab-root *::before,.ab-root *::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;transition-duration:.001ms !important}.ab-logos-track,.ab-wall-track{animation:none !important}.ab-logos .ab-dup,.ab-wall .ab-dup{display:none}.ab-logos-track{width:auto;flex-wrap:wrap;justify-content:center}.ab-wall{height:auto;-webkit-mask-image:none;mask-image:none}.ab-wall-col[data-c=\"1\"],.ab-wall-col[data-c=\"2\"]{display:block}.ab-root[data-ready] .ab-rise:not([data-in]){opacity:1;transform:none}}" +
  ".ab-root{width:100%}" +
  ".ab-crewhero{display:block;padding:0}" +
  ".ab-runway{position:relative;height:calc(var(--stage-h) + var(--n) * 52svh + 60px)}" +
  ".ab-stagewrap{position:sticky;top:64px}" +
  ".ab-stage{position:relative;height:var(--stage-h);min-height:560px;overflow:hidden;background:radial-gradient(90% 70% at 50% 100%,#efece4,var(--ab-paper) 70%);isolation:isolate;--edge:max(28px,calc((100% - 1220px) / 2 + 28px))}" +
  ".ab-glow{position:absolute;inset:0;z-index:0;background:radial-gradient(55% 50% at 50% 74%,color-mix(in srgb,var(--ac) 30%,transparent),transparent 72%);opacity:0;transition:opacity 1s var(--ab-ease);pointer-events:none}" +
  ".ab-glow[data-on]{opacity:1}" +
  ".ab-ghostwrap{position:absolute;left:var(--edge);right:var(--edge);top:38%;z-index:1;display:flex;justify-content:center;container-type:inline-size;pointer-events:none;transition:top .8s var(--ab-ease)}" +
  ".ab-ghostwrap[data-board]{top:11%;opacity:.6}" +
  ".ab-ghost{display:block;font-family:Archivo,'Arial Narrow',sans-serif;font-weight:900;font-variation-settings:'wdth' 62;text-transform:uppercase;font-size:calc(100cqi / var(--len) * 2.02);line-height:.8;letter-spacing:-.01em;color:#e6e2d8;white-space:nowrap;animation:ab-ghost-in .7s var(--ab-ease) both}" +
  ".ab-crewcanvas{position:absolute;inset:0;z-index:2;width:100%;height:100%;display:block;touch-action:pan-y}" +
  ".ab-no3d{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:3;color:var(--ab-muted)}" +
  ".ab-lineup{position:absolute;inset:0;z-index:3;display:grid;grid-template-rows:auto minmax(0,1fr) auto auto;padding:clamp(18px,3svh,34px) var(--edge) 0;pointer-events:none;transition:opacity .45s var(--ab-ease),transform .6s var(--ab-ease)}" +
  ".ab-lineup>.ab-reftop,.ab-lineup>.ab-refbottom,.ab-lineup>.ab-hint{pointer-events:auto}" +
  ".ab-lineup[data-away]{opacity:0;transform:translateY(-10px)}" +
  ".ab-lineup[data-away]>*{pointer-events:none}" +
  ".ab-pilltag{display:inline-flex;align-items:center;gap:8px;height:30px;padding:0 12px;border-radius:999px;background:rgba(255,255,255,.72);box-shadow:0 0 0 1px var(--ab-rule);font-size:12.5px;color:var(--ab-muted);white-space:nowrap}" +
  ".ab-pilltag .ab-bud{color:var(--ab-good)}" +
  ".ab-crewframe{min-height:0}" +
  ".ab-caprole{font-size:12.5px;color:var(--ab-muted);margin-bottom:4px}" +
  ".ab-hint{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:16px;height:62px;border-top:1px solid var(--ab-rule)}" +
  ".ab-hintart{position:relative;display:block;width:150px;height:36px}" +
  ".ab-hintline{position:absolute;left:0;right:6px;top:50%;border-top:1.5px dashed color-mix(in srgb,var(--ab-ink) 22%,transparent)}" +
  ".ab-hintart .ab-hintpoint{position:absolute;left:0;top:3px;width:58px;animation:ab-point 2.8s cubic-bezier(.45,0,.2,1) infinite}" +
  ".ab-hinttext{font-size:13px;color:var(--ab-muted)}" +
  ".ab-arrows{display:inline-flex;gap:8px}" +
  ".ab-handsvg{display:block;width:100%;height:auto;overflow:visible}" +
  ".ab-hfill{fill:#fffdf8;stroke:none}" +
  ".ab-hline{fill:none;stroke:#1b1c19;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}" +
  ".ab-board{position:absolute;inset:0;z-index:4;display:grid;grid-template-rows:auto minmax(0,1fr) auto;pointer-events:none;animation:ab-fade-in .55s var(--ab-ease) both}" +
  ".ab-board[data-out]{animation:ab-fade-out .36s ease both}" +
  ".ab-board>.ab-boardbar,.ab-board>.ab-states{pointer-events:auto}" +
  ".ab-boardbar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 24px}" +
  ".ab-back{height:38px;padding:0 14px 0 10px}" +
  ".ab-boardmain{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.9fr) minmax(0,1fr);gap:28px;padding:0 24px 12px;min-height:0}" +
  ".ab-who,.ab-work{align-self:center;pointer-events:auto;animation:ab-rise-in .6s var(--ab-ease) .12s both}" +
  ".ab-name{font-family:var(--ab-serif);font-weight:400;font-size:clamp(48px,5.2vw,80px);line-height:.95;letter-spacing:-.035em;color:var(--at)}" +
  ".ab-blurb{color:var(--ab-muted);margin-top:14px;max-width:36ch;font-size:15px}" +
  ".ab-does{margin-top:16px;display:grid}" +
  ".ab-does li{display:flex;align-items:center;gap:9px;padding:7px 0;border-top:1px solid var(--ab-rule);font-size:14px}" +
  ".ab-does li svg{color:var(--at)}" +
  ".ab-hire{margin-top:16px}" +
  ".ab-boardhole{display:flex;flex-direction:column;align-items:center;min-height:0}" +
  ".ab-holefig{flex:1;width:100%;min-height:0}" +
  ".ab-says{position:relative;z-index:1;font-size:13.5px;text-align:center;max-width:30ch;padding:8px 14px;border-radius:14px;background:#fff;box-shadow:var(--ab-shadow);pointer-events:auto;animation:ab-rise-in .45s var(--ab-ease) both}" +
  ".ab-says b{display:block;font-size:11px;font-weight:600;color:var(--at);letter-spacing:.02em}" +
  ".ab-work{display:grid;gap:12px}" +
  ".ab-panel{padding:12px 16px 6px;border-radius:16px;background:rgba(255,255,255,.86);box-shadow:0 0 0 1px var(--ab-rule),var(--ab-shadow)}" +
  ".ab-label{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--ab-muted);margin-bottom:4px}" +
  ".ab-live{width:7px;height:7px;border-radius:50%;background:var(--ab-good);box-shadow:0 0 0 3px color-mix(in srgb,var(--ab-good) 20%,transparent)}" +
  ".ab-run{position:relative;display:grid;grid-template-columns:70px minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--ab-rule);font-size:13.5px}" +
  ".ab-runstate{justify-self:start;font-size:11px;padding:2px 8px;border-radius:999px;background:var(--ab-soft);color:var(--ab-muted)}" +
  ".ab-runat{font-size:12px;color:var(--ab-muted)}" +
  ".ab-runbar{position:absolute;left:0;bottom:-1px;height:2px;width:100%;background:var(--ac);transform-origin:left;animation:ab-runbar 2.8s linear infinite}" +
  ".ab-subs li{display:grid;grid-template-columns:22px 76px minmax(0,1fr);align-items:center;gap:8px;padding:7px 0;border-top:1px solid var(--ab-rule);font-size:13.5px}" +
  ".ab-subs b{font-weight:600}" +
  ".ab-subs span{color:var(--ab-muted)}" +
  ".ab-subicon{display:grid;place-items:center;width:22px;height:22px;border-radius:7px;background:color-mix(in srgb,var(--ac) 24%,#fff);color:var(--at)}" +
  ".ab-states{position:relative;padding:4px 24px 12px;border-top:1px solid var(--ab-rule);container-type:inline-size}" +
  ".ab-ghost-row{position:absolute;left:24px;right:24px;top:0;text-align:center;font-size:calc((100cqi - 48px) / 16 * 1.45);animation:none}" +
  ".ab-staterow{position:relative;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}" +
  ".ab-state{display:flex;flex-direction:column;align-items:center;gap:2px;padding:2px 0 6px;border-radius:14px;transition:background-color .25s}" +
  ".ab-state[aria-pressed=\"true\"]{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ac) 60%,transparent)}" +
  ".ab-statefig{display:block;width:100%;height:clamp(78px,12.5svh,124px)}" +
  ".ab-statelabel{font-size:12.5px;font-weight:500;color:var(--ab-muted);padding-bottom:2px;border-bottom:2px solid transparent;transition:color .25s,border-color .25s}" +
  ".ab-state[aria-pressed=\"true\"] .ab-statelabel{color:var(--ab-ink);border-color:var(--ac)}" +
  ".ab-staterow .ab-statehand{position:absolute;z-index:2;left:calc((100% - 32px) / 5 * (var(--hand) + .5) + 8px * var(--hand));bottom:46%;width:54px;margin-left:-104px;transition:left .9s var(--ab-ease),opacity .3s;pointer-events:none}" +
  ".ab-staterow .ab-statehand[data-off]{left:-40px;opacity:0}" +
  ".ab-pencil{position:relative;height:60px;margin:40px 0 8px}" +
  ".ab-pencilline{position:absolute;left:0;top:28px;width:100%;height:28px;overflow:visible}" +
  ".ab-pencilline path{fill:none;stroke:var(--ab-good);stroke-width:2.2;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;vector-effect:non-scaling-stroke}" +
  ".ab-pencil .ab-pencilhand{position:absolute;left:-90px;top:-8px;width:98px;opacity:0}" +
  ".ab-pencil[data-on] .ab-pencilline path{transition:stroke-dashoffset 2.4s cubic-bezier(.45,0,.25,1) .2s;stroke-dashoffset:0}" +
  ".ab-pencil[data-on] .ab-pencilhand{animation:ab-pencil 2.4s cubic-bezier(.45,0,.25,1) .2s both}" +
  ".ab-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}" +
  ".ab-stepcard{display:flex;flex-direction:column;padding:26px;border-radius:18px;background:var(--ab-card);box-shadow:0 0 0 1px var(--ab-rule),var(--ab-shadow)}" +
  ".ab-stepn{font-family:var(--ab-serif);font-size:48px;line-height:1;color:var(--ab-good)}" +
  ".ab-stepcard h3{font-family:var(--ab-serif);font-weight:400;font-size:30px;letter-spacing:-.02em;margin:14px 0 8px}" +
  ".ab-stepcard>p:not(.ab-stepn):not(.ab-stepwho){color:var(--ab-muted)}" +
  ".ab-stepwho{display:flex;gap:6px;margin-top:auto;padding-top:18px}" +
  ".ab-stepwho span{font-size:12px;padding:3px 10px;border-radius:999px;background:color-mix(in srgb,var(--ac) 24%,#fff)}" +
  ".ab-peek{position:absolute;inset:0}" +
  ".ab-peek canvas{display:block;width:100%;height:100%}" +
  ".ab-tier-art{position:absolute;inset:0;background:radial-gradient(80% 60% at 80% 0%,rgba(184,224,74,.35),transparent 70%),radial-gradient(70% 60% at 0% 100%,rgba(114,207,163,.28),transparent 70%)}" +
  ".ab-menu-art{background:radial-gradient(70% 70% at 30% 80%,rgba(184,224,74,.45),transparent 70%),radial-gradient(60% 60% at 80% 30%,rgba(90,169,232,.35),transparent 70%),#f1eee6}" +
  ".ab-cta-art{background:linear-gradient(180deg,#f6f3ea,#e9efe2)}" +
  "@keyframes ab-ghost-in{from{opacity:0;transform:translateY(5%)}to{opacity:1;transform:none}}" +
  "@keyframes ab-fade-in{from{opacity:0}to{opacity:1}}" +
  "@keyframes ab-fade-out{from{opacity:1}to{opacity:0}}" +
  "@keyframes ab-point{0%{transform:translateX(-6px);opacity:0}12%{opacity:1}70%{transform:translateX(86px);opacity:1}86%,100%{transform:translateX(92px);opacity:0}}" +
  "@keyframes ab-runbar{from{transform:scaleX(0)}to{transform:scaleX(1)}}" +
  "@keyframes ab-pencil{0%{transform:translateX(0);opacity:0}8%{opacity:1}92%{opacity:1}100%{transform:translateX(calc(100% * 11));opacity:0}}" +
  "@media (max-width:980px){.ab-boardmain{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ab-work{display:none}}" +
  "@media (max-width:700px){.ab-stagewrap{top:72px}.ab-stage{border-radius:20px}.ab-stage{--edge:18px}.ab-hinttext{display:none}.ab-hint{grid-template-columns:auto auto;justify-content:space-between}.ab-board{display:block;overflow-y:auto;overscroll-behavior:contain}.ab-boardbar .ab-pilltag{display:none}.ab-boardmain{display:flex;flex-direction:column}.ab-boardmain{grid-template-columns:minmax(0,1fr);padding:0 14px}.ab-boardhole{order:-1;height:34svh}.ab-who{align-self:start}.ab-boardbar{padding:12px 14px}.ab-states{padding:4px 10px 10px}.ab-staterow{gap:2px}.ab-statelabel{font-size:10.5px}.ab-statehand{display:none}.ab-steps{grid-template-columns:minmax(0,1fr)}}" +
  "@media (prefers-reduced-motion:reduce){.ab-root *,.ab-root *::before,.ab-root *::after{animation:none!important;transition:none!important}.ab-pencilline path{stroke-dashoffset:0}.ab-pencilhand,.ab-hintpoint{display:none}}" +
  ".ab-reftop{margin-bottom:clamp(10px,2.2vw,30px);display:grid;grid-template-columns:auto auto minmax(0,1fr) auto;align-items:start;gap:14px 18px}" +
  ".ab-agents{font-family:Archivo,'Arial Narrow',sans-serif;font-weight:900;font-variation-settings:'wdth' 72;text-transform:uppercase;font-size:clamp(64px,10.5vw,176px);line-height:.8;letter-spacing:-.02em;color:var(--ab-brand);white-space:nowrap}" +
  ".ab-agents span{color:var(--ab-ink)}" +
  ".ab-outline{align-self:start;margin-top:.5em;height:26px;padding:0 12px;border:1.5px solid var(--ab-ink);border-radius:999px;font-family:Archivo,sans-serif;font-weight:800;font-variation-settings:'wdth' 100;font-size:11px;letter-spacing:.06em;text-transform:uppercase;display:inline-flex;align-items:center;white-space:nowrap}" +
  ".ab-reftag{justify-self:end;max-width:22em;text-align:right;font-family:Archivo,sans-serif;font-weight:700;font-variation-settings:'wdth' 100;font-size:13px;color:var(--ab-muted);margin-top:.6em}" +
  ".ab-ai{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--ab-brand);color:#fff;font-family:Archivo,sans-serif;font-weight:900;font-size:13px;margin-top:.35em}" +
  ".ab-refbottom{display:flex;flex-direction:column;align-items:center;gap:12px;padding:6px 0 14px;text-align:center}" +
  ".ab-refline{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 12px;font-size:14px;color:var(--ab-muted);animation:ab-rise-in .5s var(--ab-ease) both}" +
  ".ab-refline b{font-family:Archivo,sans-serif;font-weight:900;font-variation-settings:'wdth' 72;text-transform:uppercase;font-size:22px;letter-spacing:.01em}" +
  ".ab-refdot{width:4px;height:4px;border-radius:50%;background:currentColor;opacity:.5}" +
  "@media (max-width:700px){.ab-reftop{grid-template-columns:auto minmax(0,1fr)}.ab-reftag,.ab-ai{display:none}.ab-outline{justify-self:end}}"
