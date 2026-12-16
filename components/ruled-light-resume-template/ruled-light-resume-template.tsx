"use client"

import * as React from "react"

/**
 * Ruled Light Résumé Template
 *
 * A one-page résumé on a warm sheet, ruled by hairlines into a narrow left
 * column and a wide right one. It stays a résumé: one grid, three type roles,
 * nothing in the way of the words. The awe is in how it reads:
 *
 * - Intro: a print registration mark sits in the middle of the blank sheet and
 *   counts the rules as they draw themselves; it then glides to its corner
 *   while the light blooms in the header and the name rises letter by letter.
 * - Reading depth: Gist / Skim / Full. Gist folds every entry to one line so
 *   the whole page fits a screen; Skim keeps the paragraphs but lets them fall
 *   back while a highlighter of the same light draws under the phrases that
 *   matter; Full is the complete sheet. A live count says how long each takes.
 *   Any entry opens on its own.
 * - Light: the header wash drifts like daylight and a soft pool of it follows
 *   the pointer down the page, tinting the paper and the rules it passes.
 * - Save PDF prints a clean, full, single A4 sheet from a private frame, so the
 *   host page never has to be print-styled.
 *
 * One file, `react` only. Fonts load from Google Fonts.
 */

const FONTS =
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"

/** A paragraph as plain strings and [marked] phrases. */
export type Rich = Array<string | [string]>
export type ReadMode = "gist" | "skim" | "full"

export type Entry = { org: string; href?: string; dates: string; place?: string; title: string; gist: string; body: Rich }

export type ResumeContent = {
  role: string
  roleAside: string
  /** Small mono lines under the name, left column. */
  edition: string[]
  contacts: { label: string; href: string }[]
  education: { school: string; lines: string[] }[]
  skills: { label: string; items: string[]; gist: string }[]
  certs: { name: string; by: string }[]
  certsGist: string
  /** Right column: Experience, Projects, or any other ruled list. */
  sections: { title: string; entries: Entry[] }[]
  creedTitle: string
  creed: { word: string; gist: string; body: Rich }[]
  closing: string
}

export type RuledLightResumeTemplateProps = {
  /** Definite height of the template; the sheet scrolls inside it. */
  height?: string
  name?: string
  email?: string
  /** Replace any part of the copy. */
  content?: Partial<ResumeContent>
  /** Reading depth on load. */
  initialMode?: ReadMode
  className?: string
}

const DEFAULT: ResumeContent = {
  role: "Software developer",
  roleAside: "+ AI engineer",
  edition: ["Résumé", "Bengaluru, India"],
  contacts: [
    { label: "kedhar.pages.dev", href: "https://kedhar.pages.dev/" },
    { label: "github.com/Kedhareswer", href: "https://github.com/Kedhareswer" },
    { label: "linkedin.com/in/kedhareswernaidu", href: "https://www.linkedin.com/in/kedhareswernaidu/" },
    { label: "kaggle.com/kedhareswernaidu", href: "https://www.kaggle.com/kedhareswernaidu" },
  ],
  education: [
    { school: "Lovely Professional University", lines: ["B.Tech, Computer Science", "2021 to 2025", "CGPA 7.74"] },
    { school: "Sri Siddhartha Junior College", lines: ["Intermediate, Science", "2019 to 2021", "889 marks"] },
    { school: "Vijaya Bharathi EM High School", lines: ["Matriculation", "2019", "GPA 9.5"] },
  ],
  skills: [
    { label: "Languages", items: ["Python, TypeScript, JavaScript", "SQL, R, HTML, CSS"], gist: "Python, TypeScript, SQL" },
    { label: "AI / ML", items: ["PyTorch, TensorFlow, Scikit-learn", "Pandas, NumPy, OpenCV, RAG"], gist: "PyTorch, TensorFlow, RAG" },
    { label: "Web", items: ["React, Next.js, Tailwind CSS", "FastAPI, Node.js, Express, WebSocket"], gist: "React, Next.js, FastAPI" },
    { label: "Data and cloud", items: ["MySQL, Neon, vector DBs", "Power BI, Tableau", "AWS, Azure, Vercel"], gist: "MySQL, vector DBs, AWS" },
  ],
  certs: [
    { name: "Deep Research with LangGraph", by: "LangChain Academy, 2025" },
    { name: "Model Context Protocol", by: "Anthropic, 2025" },
    { name: "Neo4j Certified Professional", by: "Neo4j, 2025" },
    { name: "Python for Data Science", by: "Infosys, 2025" },
    { name: "GANs & Diffusion Models", by: "TensorFlow, PyTorch, 2025" },
    { name: "PyTorch Essential Training", by: "Deep learning, 2025" },
    { name: "AWS Solutions Architecture", by: "Forage job simulation, 2024" },
    { name: "Data Science Essentials", by: "Reliance Foundation, 2024" },
    { name: "Responsible AI", by: "Google, 2024" },
  ],
  certsGist: "Nine, from LangChain, Anthropic, Neo4j, Google and more",
  sections: [
    {
      title: "Experience",
      entries: [
        {
          org: "DiligenceVault",
          dates: "01/26 to now",
          place: "Bengaluru",
          title: "Software developer",
          gist: "Agent workflows that cut manual review by 60%.",
          body: [
            "Build agent-orchestration workflows over ",
            ["5,000+ financial document chunks"],
            ", with ",
            ["82% semantic retrieval precision"],
            " and under 9.5 s response time. ",
            ["Reduced manual review effort by 60%"],
            " and delivered the production REST APIs behind it, plus full-stack features in React and Next.js for a digital fund due-diligence platform.",
          ],
        },
        {
          org: "DiligenceVault",
          dates: "10/25 to 12/25",
          place: "Internship",
          title: "AI engineer intern",
          gist: "Structured data extraction for fund diligence.",
          body: [
            "Engineered ",
            ["frameworks for structured dataset extraction"],
            " and analysis in investment management, supporting institutional and wealth investors through fund diligence.",
          ],
        },
        {
          org: "upGrad",
          dates: "01/25 to 04/25",
          place: "Internship",
          title: "Research intern",
          gist: "Hybrid malware detection: Yara rules plus ML.",
          body: [
            "Built ",
            ["a hybrid malware-detection system"],
            " that combines Yara rules with machine learning, with a team, from research to implementation.",
          ],
        },
        {
          org: "Outlier.AI",
          dates: "11/24 to 01/25",
          title: "AI evaluator and trainer",
          gist: "Trained and evaluated generative AI on maths.",
          body: ["Trained generative AI models and ", ["evaluated mathematical content"], ", improving answer accuracy."],
        },
        {
          org: "Psyliq",
          dates: "01/24 to 02/24",
          place: "Internship",
          title: "Data analyst intern",
          gist: "Power BI dashboards, 25% clearer data.",
          body: [
            "Cleaned HR data and built Power BI dashboards that ",
            ["improved data comprehension by 25%"],
            ". Streamlined data processes with MySQL and Python.",
          ],
        },
        {
          org: "AIESEC",
          href: "https://aiesec.org/",
          dates: "01/23 to 12/23",
          place: "Phagwara",
          title: "Member to senior manager",
          gist: "Managed outbound global talent exchange programs.",
          body: [
            "Senior manager in Outgoing Global Talent (Aug to Dec), ",
            ["managing outbound professional exchange programs"],
            ". Before that, junior manager (May to Aug): talent outreach, candidate calls and marketing content in Canva.",
          ],
        },
      ],
    },
    {
      title: "Projects",
      entries: [
        {
          org: "ThesisFlow-AI",
          href: "https://kedhar.pages.dev/case-study/thesisflow",
          dates: "07/25",
          title: "Collaborative AI research workspace",
          gist: "AI research workspace for teams.",
          body: ["A collaborative research workspace built on ", ["AI agents and WebSocket"], ". React, Node.js."],
        },
        {
          org: "QuantumPDF",
          href: "https://kedhar.pages.dev/case-study/quantumpdf",
          dates: "06/25",
          title: "PDF intelligence assistant",
          gist: "Chat with PDFs through RAG.",
          body: ["A PDF intelligence assistant ", ["built on retrieval-augmented generation"], ". Next.js 15, vector DB, LLMs."],
        },
        {
          org: "Data Notebook",
          href: "https://kedhar.pages.dev/case-study/data-notebook",
          dates: "04/25",
          title: "Interactive data analysis platform",
          gist: "Data analysis in the browser.",
          body: ["An ", ["interactive data analysis platform"], ". Next.js, Radix UI, Recharts."],
        },
        {
          org: "21st.dev",
          href: "https://21st.dev/@kedhareswer",
          dates: "2025 to now",
          title: "Open-source React components",
          gist: "40+ UI and motion components, 3.9K saves.",
          body: ["Published ", ["40+ open-source UI and motion components"], ", with 3.9K saves."],
        },
      ],
    },
  ],
  creedTitle: "I like work that…",
  creed: [
    {
      word: "works,",
      gist: "Building things that actually work.",
      body: [
        "I prefer ",
        ["building things that actually work"],
        ": web applications, document-processing systems and data tools, across internships and production work.",
      ],
    },
    {
      word: "keeps learning,",
      gist: "A background in AI and machine learning.",
      body: ["I come from ", ["a background in AI and machine learning"], " and keep learning."],
    },
    {
      word: "solves something.",
      gist: "Solving problems with code.",
      body: ["I like ", ["solving problems with code"], "."],
    },
  ],
  closing: "Open to collaborate.",
}

// #region rlr-logic
/* Pure helpers. Lifted out and run by tests/ruled-light-resume-template.test.mjs. */
export const MODES = ["gist", "skim", "full"]
export const MODE_LABEL = { gist: "Gist", skim: "Skim", full: "Full" }

/** Milliseconds from the moment the fonts are ready. */
export const INTRO = { lineAt: 120, lineSpread: 460, markAt: 980, textAt: 1220, textSpread: 520, end: 2700 }

export function clamp01(x: number): number {
  return x < 0 ? 0 : x > 1 ? 1 : x
}
/** Frame-rate independent approach of a towards b. */
export function damp(a: number, b: number, lambda: number, dt: number): number {
  return b + (a - b) * Math.exp(-lambda * dt)
}
export function easeOut3(x: number): number {
  return 1 - Math.pow(1 - x, 3)
}
export function words(s: string): number {
  return s.trim().split(/\s+/).filter(Boolean).length
}
export function richText(r: Array<string | [string]>): string {
  return r.map((p) => (typeof p === "string" ? p : p[0])).join("")
}
export function richMarks(r: Array<string | [string]>): string {
  return r
    .filter((p) => typeof p !== "string")
    .map((p) => p[0])
    .join(" ")
}
/** Level of one entry: the page's mode, unless the reader opened it. */
export function levelOf(mode: string, open: boolean): string {
  return open ? "full" : mode
}
/** Words left in ink at a reading depth. */
export function countWords(c: any, name: string, email: string, mode: string): number {
  let n = words(name) + words(c.role) + words(c.roleAside) + words(email) + words(c.creedTitle) + words(c.closing)
  n += words("Education Skills Certified") + (mode === "gist" ? words(c.certsGist) : c.certs.reduce((a: number, k: any) => a + words(k.name) + words(k.by), 0))
  for (const l of c.edition) n += words(l)
  for (const k of c.contacts) n += words(k.label)
  for (const e of c.education) n += words(e.school) + (mode === "gist" ? words(e.lines[0] || "") : e.lines.reduce((a: number, l: string) => a + words(l), 0))
  for (const s of c.skills) n += words(s.label) + (mode === "gist" ? words(s.gist) : s.items.reduce((a: number, l: string) => a + words(l), 0))
  for (const sec of c.sections) {
    n += words(sec.title)
    for (const j of sec.entries) {
      n += words(j.org) + words(j.dates) + words(j.title)
      n += mode === "gist" ? words(j.gist) : mode === "skim" ? words(richMarks(j.body)) : words(j.place || "") + words(richText(j.body))
    }
  }
  for (const k of c.creed) n += words(k.word) + (mode === "gist" ? words(k.gist) : mode === "skim" ? words(richMarks(k.body)) : words(richText(k.body)))
  return n
}
/** Seconds to read n words at an easy 230 a minute, to the nearest five. */
export function readSeconds(n: number): number {
  return Math.max(5, Math.round((n / 230) * 60 / 5) * 5)
}
export function formatRead(sec: number): string {
  if (sec < 60) return sec + " s"
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return s ? m + " min " + s + " s" : m + " min"
}
/**
 * Delay before one rule or one block of text shows.
 * During the intro everything on screen runs on one clock, top to bottom:
 * rules first, then the words. Later (scrolled in) a rule leads its text.
 */
export function revealDelay(kind: string, frac: number, since: number): number {
  const f = clamp01(frac)
  if (kind === "line") return Math.max(0, INTRO.lineAt + f * INTRO.lineSpread - since)
  const intro = INTRO.textAt + f * INTRO.textSpread - since
  return Math.max(140, intro)
}
export function pad2(n: number): string {
  return n < 10 ? "0" + n : "" + n
}
export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
}
// #endregion

const PALETTE = {
  "--color-background": "#f7f4ed",
  "--color-foreground": "#1d1a16",
  "--color-muted-foreground": "#6d675e",
  "--color-border": "rgba(29,26,22,.14)",
  "--color-primary": "#1d1a16",
}

const GRAIN =
  'url("data:image/svg+xml,' +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .24 0 0 0 0 .2 0 0 0 0 .14 0 0 0 .1 0'/></filter><rect width='180' height='180' filter='url(#n)'/></svg>",
  ) +
  '")'

const CSS = [
  ".rlr-root{position:relative;width:100%;overflow-x:hidden;overflow-y:auto;container:rlr / inline-size;background:var(--color-background);color:var(--color-foreground);font-family:Geist,Inter,system-ui,-apple-system,'Segoe UI',sans-serif;font-size:14.5px;line-height:1.55;text-align:left;-webkit-font-smoothing:antialiased;scrollbar-width:none;--rlr-e:cubic-bezier(.2,.7,.1,1);--rlr-faint:#bbb5aa;--rlr-serif:'Instrument Serif','Iowan Old Style','Palatino Linotype',Georgia,serif;--rlr-mono:'Geist Mono',ui-monospace,'SF Mono',Menlo,Consolas,monospace;--rlr-peach:#ffd3ae;--rlr-pink:#f8c2d4;--rlr-blue:#c8dcf7;--rlr-butter:#fbe8ab}",
  ".rlr-root::-webkit-scrollbar{display:none}",
  ".rlr-root *,.rlr-root *::before,.rlr-root *::after{box-sizing:border-box}",
  ".rlr-page{position:relative;display:flex;flex-direction:column;min-height:100%;isolation:isolate;--bar:52px;--g:clamp(18px,4cqw,56px);--side:max(var(--g),calc((100cqw - 1280px)/2));--p:clamp(12px,1.5cqw,22px);--c1:clamp(196px,26cqw,330px)}",
  ".rlr-page::before{content:'';position:absolute;inset:0;z-index:-3;background-image:var(--rlr-grain);opacity:.55;pointer-events:none}",

  /* rules */
  ".rlr-vr{position:absolute;top:0;bottom:0;width:1px;z-index:-1;background:var(--color-border);clip-path:inset(0 0 100% 0);transition:clip-path 1.5s var(--rlr-e)}",
  ".rlr-vr[data-k=l]{left:var(--side)}",
  ".rlr-vr[data-k=m]{left:calc(var(--side) + var(--c1))}",
  ".rlr-vr[data-k=r]{right:var(--side)}",
  ".rlr-vr[data-in],.rlr-hr[data-in]{clip-path:inset(0)}",
  ".rlr-hr{display:block;height:1px;background:var(--color-border);clip-path:inset(0 100% 0 0);transition:clip-path 1.15s var(--rlr-e)}",
  ".rlr-hr[data-b=l],.rlr-hr[data-b=both]{margin-left:calc(-1*var(--side))}",
  ".rlr-hr[data-b=r],.rlr-hr[data-b=both]{margin-right:calc(-1*var(--side))}",

  /* text reveal */
  ".rlr-r{opacity:0;transform:translateY(12px);filter:blur(6px);transition:opacity .7s ease-out,transform .85s var(--rlr-e),filter .7s ease-out}",
  ".rlr-r[data-in]{opacity:1;transform:none;filter:none}",

  /* light */
  ".rlr-lightwrap{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:-2}",
  ".rlr-light{position:absolute;left:0;top:0;width:640px;height:640px;margin:-320px 0 0 -320px;opacity:0;transition:opacity .9s ease-out}",
  ".rlr-light[data-on]{opacity:.62}",
  ".rlr-light i{position:absolute;inset:0;background:radial-gradient(closest-side at 36% 40%,var(--rlr-peach),transparent 62%),radial-gradient(closest-side at 66% 38%,var(--rlr-pink),transparent 60%),radial-gradient(closest-side at 50% 68%,var(--rlr-blue),transparent 62%);animation:rlr-turn 18s linear infinite}",
  "@keyframes rlr-turn{to{transform:rotate(360deg)}}",
  ".rlr-wash{position:absolute;left:0;right:0;top:0;height:calc(100% + 70px);overflow:hidden;pointer-events:none;z-index:-2;opacity:0;transition:opacity 2s ease-out;-webkit-mask-image:linear-gradient(#000 46%,transparent);mask-image:linear-gradient(#000 46%,transparent)}",
  ".rlr-wash[data-foot]{top:auto;bottom:0;left:calc(-1*var(--side));right:calc(-1*var(--side));height:calc(100% + 40px);-webkit-mask-image:linear-gradient(transparent,#000 70%);mask-image:linear-gradient(transparent,#000 70%)}",
  ".rlr-root[data-phase=set] .rlr-wash,.rlr-root[data-phase=done] .rlr-wash{opacity:1}",
  ".rlr-wash i{position:absolute;width:var(--s);aspect-ratio:1;left:var(--x);top:var(--y);border-radius:50%;background:radial-gradient(closest-side,var(--c),transparent);animation:rlr-drift var(--d) ease-in-out infinite alternate}",
  "@keyframes rlr-drift{from{transform:translate3d(-5%,-3%,0) scale(1)}to{transform:translate3d(7%,5%,0) scale(1.14)}}",

  /* bar */
  ".rlr-bar{position:sticky;top:0;z-index:5;height:var(--bar);margin:0 var(--side);display:grid;grid-template-columns:var(--c1) minmax(0,1fr);align-items:center}",
  ".rlr-bar::before{content:'';position:absolute;inset:0 calc(-1*var(--side));z-index:-1;background:rgba(247,244,237,.82);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border-bottom:1px solid var(--color-border);opacity:0;transition:opacity .35s ease-out}",
  ".rlr-root[data-stuck] .rlr-bar::before{opacity:1}",
  ".rlr-tools{grid-column:2;display:flex;align-items:center;gap:12px;padding:0 var(--p);min-width:0}",
  ".rlr-lab{font:500 11px/1 var(--rlr-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--color-muted-foreground)}",
  ".rlr-seg{position:relative;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));padding:2px;border:1px solid var(--color-border);border-radius:999px;background:rgba(255,255,255,.5)}",
  ".rlr-seg label{position:relative;z-index:1;display:grid;place-items:center;height:26px;padding:0 13px;font:500 11px/1 var(--rlr-mono);letter-spacing:.07em;text-transform:uppercase;color:var(--color-muted-foreground);cursor:pointer;transition:color .35s ease-out}",
  ".rlr-seg label[data-on]{color:var(--color-background)}",
  ".rlr-seg input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}",
  ".rlr-seg:has(input:focus-visible){outline:2px solid var(--color-foreground);outline-offset:2px}",
  ".rlr-thumb{position:absolute;top:2px;bottom:2px;left:2px;width:calc((100% - 4px)/3);border-radius:999px;background:var(--color-foreground);transition:transform .55s var(--rlr-e)}",
  ".rlr-read{font:400 11px/1 var(--rlr-mono);letter-spacing:.05em;text-transform:uppercase;color:var(--color-muted-foreground);white-space:nowrap;font-variant-numeric:tabular-nums}",
  ".rlr-read b{font-weight:500;color:var(--color-foreground)}",
  ".rlr-pdf{margin-left:auto;display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 13px 0 14px;border:0;border-radius:999px;background:var(--color-foreground);color:var(--color-background);font:500 11px/1 var(--rlr-mono);letter-spacing:.07em;text-transform:uppercase;white-space:nowrap;cursor:pointer;transition:transform .25s ease-out}",
  ".rlr-pdf svg{width:11px;height:11px;transition:transform .35s var(--rlr-e)}",
  ".rlr-pdf:hover svg{transform:translateY(2px)}",
  ".rlr-pdf:active{transform:scale(.97)}",
  ".rlr-pdf:focus-visible,.rlr-root a:focus-visible,.rlr-tog:focus-visible,.rlr-mark:focus-visible,.rlr-top:focus-visible{outline:2px solid var(--color-foreground);outline-offset:3px;border-radius:4px}",

  /* header */
  ".rlr-head{position:relative;margin-top:calc(-1*var(--bar));padding-top:calc(var(--bar) + clamp(14px,2.6cqw,34px))}",
  ".rlr-name{margin:0 var(--side);padding:0 var(--p) .06em;font:italic 400 clamp(56px,13.4cqw,196px)/.9 var(--rlr-serif);letter-spacing:-.022em;white-space:nowrap;clip-path:inset(-.12em -.3em -.04em -.3em)}",
  ".rlr-name span{display:inline-block;transform:translateY(118%) rotate(5deg);transform-origin:0 100%;transition:transform 1.05s var(--rlr-e);transition-delay:calc(var(--i)*38ms)}",
  ".rlr-root[data-phase=set] .rlr-name span,.rlr-root[data-phase=done] .rlr-name span{transform:none}",
  ".rlr-info{display:grid;grid-template-columns:var(--c1) minmax(0,1fr);align-items:baseline;margin:clamp(12px,2cqw,26px) var(--side) 0}",
  ".rlr-info>div{padding:0 var(--p) clamp(18px,2.4cqw,30px)}",
  ".rlr-mono{font:400 11.5px/1.7 var(--rlr-mono);letter-spacing:.05em;text-transform:uppercase;color:var(--color-muted-foreground);margin:0}",
  ".rlr-mono b{font-weight:500;color:var(--color-foreground)}",
  ".rlr-role{margin:0 0 8px;font-size:17px;line-height:1.35;font-weight:500}",
  ".rlr-role span{font-weight:400;color:var(--rlr-faint)}",
  ".rlr-links{margin:0;padding:0;list-style:none;color:var(--color-muted-foreground);font-size:15px;line-height:1.6}",
  ".rlr-root a{color:inherit;text-decoration:none;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size .45s var(--rlr-e),color .3s ease-out}",
  ".rlr-root a:hover{color:var(--color-foreground);background-size:100% 1px}",
  ".rlr-mark{position:absolute;top:calc(var(--bar) + clamp(14px,2.6cqw,34px));right:calc(var(--side) + var(--p));z-index:6;width:34px;height:34px;padding:0;border:0;background:none;color:var(--color-foreground);cursor:pointer;transition:transform 1s cubic-bezier(.62,0,.16,1),opacity .35s ease-out}",
  ".rlr-root:not([data-phase]) .rlr-mark{opacity:0}",
  ".rlr-mark span{display:block;width:100%;height:100%;transition:transform 1s cubic-bezier(.62,0,.16,1)}",
  ".rlr-root[data-phase=pre] .rlr-mark span{transform:rotate(-90deg)}",
  ".rlr-root[data-phase=draw] .rlr-mark span{transform:rotate(90deg);transition:transform .95s linear}",
  ".rlr-root[data-phase=set] .rlr-mark span{transform:rotate(180deg)}",
  ".rlr-root[data-phase=done] .rlr-mark span{transform:none;transition:none}",
  ".rlr-mark svg{display:block;width:100%;height:100%;transition:transform .6s var(--rlr-e)}",
  ".rlr-mark:hover svg{transform:rotate(90deg)}",
  ".rlr-count{position:absolute;left:0;right:0;z-index:6;margin:0;text-align:center;font:400 11px/1 var(--rlr-mono);letter-spacing:.14em;text-transform:uppercase;color:var(--color-muted-foreground);font-variant-numeric:tabular-nums;pointer-events:none;opacity:0;transition:opacity .4s ease-out}",
  ".rlr-root[data-phase=pre] .rlr-count,.rlr-root[data-phase=draw] .rlr-count{opacity:1}",

  /* body */
  ".rlr-body{display:grid;grid-template-columns:var(--c1) minmax(0,1fr);margin:0 var(--side)}",
  ".rlr-h2{margin:0;padding:clamp(20px,2.8cqw,34px) var(--p) 12px;font:400 clamp(24px,2.3cqw,30px)/1.1 var(--rlr-serif);letter-spacing:-.005em}",
  ".rlr-cell{padding:16px var(--p) 8px}",
  ".rlr-cell p{margin:0}",
  ".rlr-certs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,max(190px,calc((100% - 2*var(--p)) / 3))),1fr));column-gap:var(--p)}",
  ".rlr-list{margin:0 0 16px;color:var(--color-muted-foreground)}",
  ".rlr-list .rlr-mono{color:var(--color-foreground);margin-bottom:2px}",
  ".rlr-job{position:relative;display:grid;grid-template-columns:clamp(118px,13cqw,170px) minmax(0,1fr);column-gap:var(--p);padding:18px var(--p) 20px}",
  ".rlr-job::before,.rlr-creed-row::before{content:'';position:absolute;top:-1px;left:0;right:calc(-1*var(--side));height:1px;background:linear-gradient(90deg,#f2a25c,#ea7fa6 48%,#7fa9e6);transform:scaleX(0);transform-origin:0 50%;transition:transform .7s var(--rlr-e)}",
  ".rlr-creed-row::before{left:calc(-1*var(--side))}",
  ".rlr-meta .rlr-mono{line-height:1.6}",
  ".rlr-meta a{position:relative;z-index:1}",
  ".rlr-cell .rlr-list .rlr-mono+p{margin-top:0}",
  ".rlr-cell .rlr-fold .rlr-list{margin-bottom:0;padding-bottom:10px}",
  ".rlr-cell .rlr-fold .rlr-list .rlr-mono{color:var(--color-muted-foreground);margin:0}",
  ".rlr-cell .rlr-fold .rlr-list>p:first-child{color:var(--color-foreground)}",
  ".rlr-title{margin:0;font:500 11.5px/1.6 var(--rlr-mono);letter-spacing:.06em;text-transform:uppercase}",
  ".rlr-tog{display:flex;align-items:baseline;justify-content:space-between;gap:12px;width:100%;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;letter-spacing:inherit;text-transform:inherit;text-align:left;cursor:pointer}",
  ".rlr-tog:disabled{cursor:default}",
  ".rlr-u:not([data-level=full]) .rlr-tog::after{content:'';position:absolute;inset:0}",
  ".rlr-plus{position:relative;flex:none;width:9px;height:9px;align-self:center;transition:transform .5s var(--rlr-e),opacity .3s ease-out}",
  ".rlr-plus::before,.rlr-plus::after{content:'';position:absolute;left:0;right:0;top:4px;height:1px;background:currentColor}",
  ".rlr-plus::after{transform:rotate(90deg)}",
  ".rlr-u[data-open] .rlr-plus{transform:rotate(135deg)}",
  ".rlr-root[data-mode=full] .rlr-plus{opacity:0}",
  ".rlr-rich{margin:5px 0 0;max-width:62ch;padding-right:.16em;color:var(--color-muted-foreground);transition:color .5s ease-out}",
  ".rlr-short{margin:5px 0 0;max-width:62ch;color:var(--color-foreground)}",
  ".rlr-rich mark{color:inherit;background:linear-gradient(100deg,var(--h1),var(--h2)) 0 78%/0 68% no-repeat;border-radius:2px;padding:0 .14em;margin:0 -.14em;-webkit-box-decoration-break:clone;box-decoration-break:clone;transition:background-size .5s var(--rlr-e),color .45s ease-out}",
  ".rlr-rich mark:nth-of-type(3n+1){--h1:#ffdcbd;--h2:#fbd0dc}",
  ".rlr-rich mark:nth-of-type(3n+2){--h1:#f9cfdc;--h2:#d5e2f8}",
  ".rlr-rich mark:nth-of-type(3n){--h1:#d2e1f8;--h2:#fbeab5}",
  ".rlr-u[data-level=skim] .rlr-rich{color:var(--rlr-faint)}",
  ".rlr-u[data-level=skim] .rlr-rich mark{color:var(--color-foreground);background-size:100% 68%;transition:background-size .8s var(--rlr-e) calc(var(--m)*70ms + 160ms),color .45s ease-out}",

  /* folds: exit first, enter after */
  ".rlr-fold{display:grid;grid-template-rows:1fr;opacity:1;transition:grid-template-rows .6s var(--rlr-e),opacity .42s ease-out .2s}",
  ".rlr-fold>div{overflow:hidden;overflow:clip;min-height:0}",
  ".rlr-u[data-level=gist] .rlr-fold[data-f=full],.rlr-u:not([data-level=gist]) .rlr-fold[data-f=short]{grid-template-rows:0fr;opacity:0;transition:grid-template-rows .6s var(--rlr-e),opacity .2s ease-out}",

  /* creed */
  ".rlr-creed{margin:clamp(10px,2cqw,26px) var(--side) 0}",
  ".rlr-creed .rlr-h2{padding-top:clamp(26px,3.4cqw,44px);padding-bottom:16px}",
  ".rlr-creed-row{position:relative;display:grid;grid-template-columns:var(--c1) minmax(0,1fr);align-items:baseline}",
  ".rlr-creed-row>div{padding:15px var(--p) 17px}",
  ".rlr-word{margin:0;font:italic 400 clamp(26px,2.9cqw,38px)/1.15 var(--rlr-serif);color:var(--color-foreground)}",
  ".rlr-word .rlr-tog{align-items:center}",
  ".rlr-creed-row .rlr-rich,.rlr-creed-row .rlr-short{margin-top:0;font-size:15px}",

  /* foot */
  ".rlr-foot{position:relative;margin:auto var(--side) 0}",
  ".rlr-foot-grid{display:grid;grid-template-columns:var(--c1) minmax(0,1fr);align-items:baseline}",
  ".rlr-foot-grid>div{padding:clamp(22px,3cqw,38px) var(--p) clamp(34px,4.6cqw,64px)}",
  ".rlr-closing{margin:0;font:400 clamp(30px,4.4cqw,60px)/1.12 var(--rlr-serif);letter-spacing:-.012em}",
  ".rlr-mail{display:inline-block;margin-top:.22em;font:italic 400 clamp(19px,2.9cqw,38px)/1.25 var(--rlr-serif);color:var(--color-foreground)}",
  ".rlr-root a.rlr-mail{background-size:100% 1px;background-image:linear-gradient(var(--color-border),var(--color-border))}",
  ".rlr-root a.rlr-mail:hover{background-image:linear-gradient(90deg,#f2a25c,#ea7fa6 48%,#7fa9e6)}",
  ".rlr-foot-row{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:clamp(18px,2.4cqw,30px)}",
  ".rlr-top{padding:0;border:0;background:none;cursor:pointer}",
  ".rlr-top:hover,.rlr-foot-row a:hover{color:var(--color-foreground)}",

  "@media (hover:hover){.rlr-u:not([data-level=full]):hover::before,.rlr-job:hover::before,.rlr-creed-row:hover::before{transform:scaleX(1)}}",

  /* narrow: one column, experience first */
  "@container rlr (max-width:759px){",
  ".rlr-vr[data-k=m]{display:none}",
  ".rlr-hr[data-b]{margin-left:calc(-1*var(--side));margin-right:calc(-1*var(--side))}",
  ".rlr-bar,.rlr-info,.rlr-body,.rlr-creed-row,.rlr-foot-grid{grid-template-columns:minmax(0,1fr)}",
  ".rlr-tools{grid-column:1;justify-content:flex-end}",
  ".rlr-pdf{margin-left:0}",
  ".rlr-lab{display:none}",
  ".rlr-info>div:first-child{padding-bottom:10px}",
  ".rlr-info>div:first-child .rlr-mono{display:flex;gap:0 14px;flex-wrap:wrap}",
  ".rlr-main{order:-1}",
  ".rlr-job{grid-template-columns:minmax(0,1fr);row-gap:4px}",
  ".rlr-job::before,.rlr-creed-row::before{left:calc(-1*var(--side))}",
  ".rlr-meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 12px}",
  ".rlr-creed-row>div:first-child{padding-bottom:0}",
  ".rlr-creed-row>div:last-child{padding-top:4px}",
  ".rlr-foot-grid>div:first-child{padding-bottom:0}",
  ".rlr-foot-grid>div:last-child{padding-top:8px}",
  "}",
  "@container rlr (max-width:519px){.rlr-read span{display:none}.rlr-seg label{padding:0 11px}}",
  "@container rlr (max-width:379px){.rlr-read{display:none}}",

  ".rlr-root[data-reset] *,.rlr-root[data-reset] *::before{transition:none !important}",
  ".rlr-root[data-leaving] .rlr-page{opacity:0;transition:opacity .3s ease}",
  "@media (prefers-reduced-motion:reduce){.rlr-root *,.rlr-root *::before,.rlr-root *::after{transition:none !important;animation:none !important}.rlr-r,.rlr-name span{opacity:1 !important;transform:none !important;filter:none !important}.rlr-hr,.rlr-vr{clip-path:none !important}.rlr-wash{opacity:1 !important}.rlr-count,.rlr-light{display:none}}",
].join("\n")

/* Only ever used inside the private print frame. */
const PRINT_CSS = [
  "@page{size:A4;margin:0}",
  ".rlr-print{width:210mm;height:auto !important;overflow:visible;font-size:9.4px;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
  ".rlr-print .rlr-page{--bar:0px;--g:10mm;--side:10mm;--c1:50mm;--p:3.8mm;min-height:296mm}",
  ".rlr-print *,.rlr-print *::before,.rlr-print *::after{transition:none !important;animation:none !important}",
  ".rlr-print .rlr-r,.rlr-print .rlr-name span{opacity:1 !important;transform:none !important;filter:none !important}",
  ".rlr-print .rlr-hr,.rlr-print .rlr-vr{clip-path:none !important}",
  ".rlr-print .rlr-wash{opacity:1 !important}",
  ".rlr-print .rlr-bar,.rlr-print .rlr-lightwrap,.rlr-print .rlr-count,.rlr-print .rlr-plus,.rlr-print .rlr-top,.rlr-print .rlr-fold[data-f=short]{display:none !important}",
  ".rlr-print .rlr-mark{transform:none !important;opacity:1 !important;top:7.6mm;width:26px;height:26px}",
  ".rlr-print .rlr-head{padding-top:6mm}",
  ".rlr-print .rlr-name{font-size:79px}",
  ".rlr-print .rlr-info{margin-top:3mm}",
  ".rlr-print .rlr-info>div{padding-bottom:3mm}",
  ".rlr-print .rlr-role{font-size:11px;margin-bottom:3px}",
  ".rlr-print .rlr-links{font-size:9.4px;line-height:1.5}",
  ".rlr-print .rlr-mono,.rlr-print .rlr-title{font-size:7.4px}",
  ".rlr-print .rlr-h2{font-size:16.8px;padding-top:3mm;padding-bottom:1.4mm}",
  ".rlr-print .rlr-job{padding-top:1.45mm;padding-bottom:1.6mm;grid-template-columns:26mm minmax(0,1fr);break-inside:avoid}",
  ".rlr-print .rlr-rich,.rlr-print .rlr-short{margin-top:1.5px;max-width:none}",
  ".rlr-print .rlr-cell{padding-top:2.1mm;padding-bottom:1mm}",
  ".rlr-print .rlr-certs{grid-template-columns:repeat(3,minmax(0,1fr))}",
  ".rlr-print .rlr-foot{display:none}",
  ".rlr-print .rlr-list{margin-bottom:1.3mm}",
  ".rlr-print .rlr-list .rlr-mono{margin-bottom:1px}",
  ".rlr-print .rlr-cell .rlr-fold .rlr-list{padding-bottom:1.4mm}",
  ".rlr-print .rlr-creed{margin-top:0}",
  ".rlr-print .rlr-creed .rlr-h2{padding-top:3mm;padding-bottom:1.4mm}",
  ".rlr-print .rlr-creed-row{break-inside:avoid}",
  ".rlr-print .rlr-creed-row>div{padding-top:1.1mm;padding-bottom:1.4mm}",
  ".rlr-print .rlr-word{font-size:18.2px}",
  ".rlr-print .rlr-creed-row .rlr-rich{font-size:9.4px}",
  ".rlr-print .rlr-foot-grid>div{padding-top:2.6mm;padding-bottom:3mm}",
  ".rlr-print .rlr-closing{font-size:21.3px}",
  ".rlr-print .rlr-mail{font-size:15.2px}",
  ".rlr-print .rlr-foot-row{margin-top:1.8mm;gap:1mm 4mm}",
].join("\n")

function RichText(props: { parts: Rich; className?: string }) {
  let m = 0
  return (
    <p className={"rlr-rich" + (props.className ? " " + props.className : "")}>
      {props.parts.map((p, i) =>
        typeof p === "string" ? (
          <React.Fragment key={i}>{p}</React.Fragment>
        ) : (
          <mark key={i} style={{ "--m": m++ } as React.CSSProperties}>
            {p[0]}
          </mark>
        ),
      )}
    </p>
  )
}

/** Two stacked folds: the full text and its one-line gist. CSS picks one from the entry's level. */
function Folds(props: { showFull: boolean; full: React.ReactNode; short: React.ReactNode }) {
  return (
    <>
      <div className="rlr-fold" data-f="full" aria-hidden={props.showFull ? undefined : true}>
        <div>{props.full}</div>
      </div>
      <div className="rlr-fold" data-f="short" aria-hidden={props.showFull ? true : undefined}>
        <div>{props.short}</div>
      </div>
    </>
  )
}

export function RuledLightResumeTemplate(props: RuledLightResumeTemplateProps) {
  const height = props.height ?? "100svh"
  const name = props.name ?? "Kedhareswer"
  const email = props.email ?? "kedhareswer.12110626@gmail.com"
  const c: ResumeContent = { ...DEFAULT, ...(props.content || {}) }

  const [mode, setMode] = React.useState((props.initialMode ?? "full") as ReadMode)
  const [open, setOpen] = React.useState({} as Record<string, boolean>)
  const [run, setRun] = React.useState(0)
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const pageRef = React.useRef(null as HTMLDivElement | null)
  const markRef = React.useRef(null as HTMLButtonElement | null)
  const countRef = React.useRef(null as HTMLParagraphElement | null)
  const lightRef = React.useRef(null as HTMLDivElement | null)
  const wordsRef = React.useRef(null as HTMLElement | null)
  const shownWords = React.useRef(0)
  const group = React.useId()

  const total = countWords(c, name, email, mode)

  const pick = (m: ReadMode) => {
    setMode(m)
    setOpen({})
  }
  /* Replay: the sheet fades out first, so the reset never cuts. */
  const replay = () => {
    const root = rootRef.current
    if (!root || root.hasAttribute("data-leaving")) return
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setRun((n) => n + 1)
    root.setAttribute("data-leaving", "")
    window.setTimeout(() => setRun((n) => n + 1), 320)
  }
  const toggle = (k: string) => setOpen((o) => ({ ...o, [k]: !o[k] }))
  const lv = (k: string) => levelOf(mode, !!open[k])

  /* Intro: the mark counts the rules in, then everything on screen sets top to bottom. */
  React.useEffect(() => {
    const root = rootRef.current
    const mark = markRef.current
    const count = countRef.current
    if (!root || !mark || !count) return
    const items = Array.from(root.querySelectorAll("[data-rv]")) as HTMLElement[]
    const lines = items.filter((e) => e.dataset.rv === "line").length
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let alive = true
    let raf = 0
    let io = null as IntersectionObserver | null
    const timers: number[] = []

    root.setAttribute("data-reset", "")
    root.removeAttribute("data-leaving")
    for (const e of items) {
      e.removeAttribute("data-in")
      e.style.transitionDelay = ""
    }
    mark.style.transform = ""
    if (reduce) {
      for (const e of items) e.setAttribute("data-in", "")
      root.setAttribute("data-phase", "done")
      root.removeAttribute("data-reset")
      return
    }
    root.scrollTop = 0
    const rr = root.getBoundingClientRect()
    const mr = mark.getBoundingClientRect()
    const dx = rr.left + rr.width / 2 - (mr.left + mr.width / 2)
    const dy = rr.top + rr.height / 2 - (mr.top + mr.height / 2) - 12
    mark.style.transform = "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px)"
    count.style.top = (rr.height / 2 + 22).toFixed(1) + "px"
    count.textContent = "Ruling 00 / " + pad2(lines)
    root.setAttribute("data-phase", "pre")

    const start = () => {
      if (!alive) return
      root.removeAttribute("data-reset")
      root.setAttribute("data-phase", "draw")
      const t0 = performance.now()
      const vh = rr.height || 1
      io = new IntersectionObserver(
        (entries) => {
          const since = performance.now() - t0
          for (const en of entries) {
            if (!en.isIntersecting) continue
            const el = en.target as HTMLElement
            if (io) io.unobserve(el)
            const top = en.boundingClientRect.top - (en.rootBounds ? en.rootBounds.top : 0)
            el.style.transitionDelay = Math.round(revealDelay(el.dataset.rv || "text", top / vh, since)) + "ms"
            el.setAttribute("data-in", "")
          }
        },
        { root, rootMargin: "0px 0px -5% 0px" },
      )
      for (const e of items) io.observe(e)
      const tick = (now: number) => {
        const k = clamp01((now - t0 - INTRO.lineAt) / (INTRO.markAt - INTRO.lineAt - 120))
        count.textContent = "Ruling " + pad2(Math.round(easeOut3(k) * lines)) + " / " + pad2(lines)
        if (k < 1 && alive) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
      timers.push(
        window.setTimeout(() => {
          root.setAttribute("data-phase", "set")
          mark.style.transform = ""
        }, INTRO.markAt),
        window.setTimeout(() => root.setAttribute("data-phase", "done"), INTRO.end),
      )
    }
    const fonts = document.fonts ? document.fonts.ready : Promise.resolve()
    Promise.race([fonts, new Promise((r) => window.setTimeout(r, 1500))]).then(() => {
      if (alive) raf = requestAnimationFrame(() => (raf = requestAnimationFrame(start)))
    })
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      for (const t of timers) window.clearTimeout(t)
      if (io) io.disconnect()
    }
  }, [run])

  /* A pool of the header's light follows the pointer down the sheet. */
  React.useEffect(() => {
    const root = rootRef.current
    const light = lightRef.current
    if (!root || !light) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let cx = 0
    let cy = 0
    let x = 0
    let y = 0
    let tx = 0
    let ty = 0
    let raf = 0
    let last = 0
    let seen = false
    let stuck = false
    const aim = () => {
      const r = root.getBoundingClientRect()
      tx = cx - r.left
      ty = cy - r.top + root.scrollTop
    }
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      x = damp(x, tx, 7, dt)
      y = damp(y, ty, 7, dt)
      light.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)"
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(tick) : 0
    }
    const kick = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const move = (e: PointerEvent) => {
      if (reduce || e.pointerType === "touch") return
      cx = e.clientX
      cy = e.clientY
      aim()
      if (!seen) {
        seen = true
        x = tx
        y = ty
      }
      light.setAttribute("data-on", "")
      kick()
    }
    const leave = () => light.removeAttribute("data-on")
    const scroll = () => {
      const s = root.scrollTop > 6
      if (s !== stuck) {
        stuck = s
        root.toggleAttribute("data-stuck", s)
      }
      if (seen) {
        aim()
        kick()
      }
    }
    root.addEventListener("pointermove", move)
    root.addEventListener("pointerleave", leave)
    root.addEventListener("scroll", scroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      root.removeEventListener("pointermove", move)
      root.removeEventListener("pointerleave", leave)
      root.removeEventListener("scroll", scroll)
    }
  }, [])

  /* The word count rolls to its new value. */
  React.useEffect(() => {
    const el = wordsRef.current
    if (!el) return
    const from = shownWords.current || total
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce || from === total) {
      shownWords.current = total
      el.textContent = "" + total
      return
    }
    let raf = 0
    const t0 = performance.now()
    const tick = (now: number) => {
      const k = clamp01((now - t0) / 650)
      const v = Math.round(from + (total - from) * easeOut3(k))
      shownWords.current = v
      el.textContent = "" + v
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [total])

  /* Print a clean, full sheet from a private frame: the host page is never print-styled. */
  const savePdf = () => {
    const page = pageRef.current
    if (!page) return
    const copy = page.cloneNode(true) as HTMLElement
    copy.querySelectorAll("[data-level]").forEach((e) => e.setAttribute("data-level", "full"))
    copy.querySelectorAll("[style]").forEach((e) => {
      const s = (e as HTMLElement).style
      s.transitionDelay = ""
      s.transform = ""
    })
    const vars = Object.entries({ ...PALETTE, "--rlr-grain": "none" })
      .map(([k, v]) => k + ":" + v)
      .join(";")
    const html =
      '<!doctype html><html lang="en"><head><meta charset="utf-8"><title>' +
      escapeHtml(name) +
      " - Résumé</title>" +
      '<link rel="stylesheet" href="' +
      FONTS.replace(/&/g, "&amp;") +
      '"><style>' +
      CSS +
      "\n" +
      PRINT_CSS +
      '</style></head><body style="margin:0"><div class="rlr-root rlr-print" data-mode="full" data-phase="done" style="' +
      vars +
      '">' +
      copy.outerHTML +
      "</div></body></html>"
    const old = document.querySelector("iframe[data-rlr-print]")
    if (old) old.remove()
    const frame = document.createElement("iframe")
    frame.setAttribute("data-rlr-print", "")
    frame.setAttribute("aria-hidden", "true")
    frame.tabIndex = -1
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none"
    frame.onload = () => {
      const w = frame.contentWindow
      const d = frame.contentDocument
      if (!w || !d) return
      const go = () => {
        w.focus()
        w.print()
      }
      const ready = d.fonts ? d.fonts.ready : Promise.resolve()
      Promise.race([ready, new Promise((r) => window.setTimeout(r, 1500))]).then(() => window.setTimeout(go, 60))
      w.addEventListener("afterprint", () => window.setTimeout(() => frame.remove(), 400))
    }
    frame.srcdoc = html
    document.body.appendChild(frame)
  }

  const toTop = () => {
    const root = rootRef.current
    if (!root) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    root.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
  }

  const full = mode === "full"
  const modeAt = MODES.indexOf(mode)

  return (
    <div
      ref={rootRef}
      className={"rlr-root" + (props.className ? " " + props.className : "")}
      data-mode={mode}
      style={{ height, "--rlr-grain": GRAIN, ...PALETTE } as React.CSSProperties}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={FONTS} />
      <style>{CSS}</style>
      <div ref={pageRef} className="rlr-page">
        <div className="rlr-lightwrap" aria-hidden="true">
          <div ref={lightRef} className="rlr-light">
            <i />
          </div>
        </div>
        <i className="rlr-vr" data-k="l" data-rv="line" aria-hidden="true" />
        <i className="rlr-vr" data-k="m" data-rv="line" aria-hidden="true" />
        <i className="rlr-vr" data-k="r" data-rv="line" aria-hidden="true" />
        <p ref={countRef} className="rlr-count" aria-hidden="true" />

        <div className="rlr-bar">
          <div className="rlr-tools rlr-r" data-rv="text">
            <span className="rlr-lab" id={group + "l"}>
              Read
            </span>
            <div className="rlr-seg" role="radiogroup" aria-labelledby={group + "l"}>
              <i className="rlr-thumb" aria-hidden="true" style={{ transform: "translateX(" + modeAt * 100 + "%)" }} />
              {(MODES as ReadMode[]).map((m) => (
                <label key={m} data-on={m === mode ? "" : undefined}>
                  <input type="radio" name={group} value={m} checked={m === mode} onChange={() => pick(m)} />
                  {MODE_LABEL[m]}
                </label>
              ))}
            </div>
            <span className="rlr-read" aria-live="polite">
              <b ref={wordsRef}>{total}</b> words<span> · {formatRead(readSeconds(total))}</span>
            </span>
            <button type="button" className="rlr-pdf" onClick={savePdf}>
              Save PDF
              <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true">
                <path d="M6 1v8M2.5 6 6 9.5 9.5 6M1.5 11h9" />
              </svg>
            </button>
          </div>
        </div>

        <header className="rlr-head">
          <div className="rlr-wash" aria-hidden="true">
            <i style={{ "--c": "var(--rlr-peach)", "--s": "62cqw", "--x": "2%", "--y": "-34cqw", "--d": "17s" } as React.CSSProperties} />
            <i style={{ "--c": "var(--rlr-butter)", "--s": "44cqw", "--x": "30%", "--y": "-30cqw", "--d": "13s" } as React.CSSProperties} />
            <i style={{ "--c": "var(--rlr-pink)", "--s": "58cqw", "--x": "56%", "--y": "-28cqw", "--d": "19s" } as React.CSSProperties} />
            <i style={{ "--c": "var(--rlr-blue)", "--s": "52cqw", "--x": "-20%", "--y": "-4cqw", "--d": "15s" } as React.CSSProperties} />
            <i style={{ "--c": "var(--rlr-blue)", "--s": "46cqw", "--x": "70%", "--y": "0cqw", "--d": "21s" } as React.CSSProperties} />
          </div>
          <button ref={markRef} type="button" className="rlr-mark" aria-label="Replay the intro" onClick={replay}>
            <span>
              <svg viewBox="0 0 34 34" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden="true">
                <circle cx="17" cy="17" r="9.5" />
                <circle cx="17" cy="17" r="3.2" fill="currentColor" stroke="none" />
                <path d="M17 1v32M1 17h32" />
              </svg>
            </span>
          </button>
          <h1 className="rlr-name" aria-label={name}>
            {name.split("").map((ch, i) => (
              <span key={i} aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </h1>
          <div className="rlr-info">
            <div className="rlr-r" data-rv="text">
              <p className="rlr-mono">
                {c.edition.map((l, i) => (
                  <React.Fragment key={i}>
                    {i === 0 ? <b>{l}</b> : <span>{l}</span>}
                    <br />
                  </React.Fragment>
                ))}
              </p>
            </div>
            <div className="rlr-r" data-rv="text">
              <p className="rlr-role">
                {c.role} <span>{c.roleAside}</span>
              </p>
              <ul className="rlr-links">
                <li>
                  <a href={"mailto:" + email}>{email}</a>
                </li>
                {c.contacts.map((k) => (
                  <li key={k.href}>
                    <a href={k.href} target="_blank" rel="noreferrer">
                      {k.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <i className="rlr-hr" data-rv="line" aria-hidden="true" />
        </header>

        <div className="rlr-body">
          <aside>
            <h2 className="rlr-h2 rlr-r" data-rv="text">
              Education
            </h2>
            <i className="rlr-hr" data-b="l" data-rv="line" aria-hidden="true" />
            <div className="rlr-cell rlr-u" data-level={mode}>
              {c.education.map((e) => (
                <div className="rlr-list rlr-r" data-rv="text" key={e.school}>
                  <p className="rlr-mono">{e.school}</p>
                  <p>{e.lines[0]}</p>
                  <div className="rlr-fold" data-f="full" aria-hidden={mode === "gist" ? true : undefined}>
                    <div>
                      {e.lines.slice(1).map((l) => (
                        <p key={l}>{l}</p>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <h2 className="rlr-h2 rlr-r" data-rv="text">
              Skills
            </h2>
            <i className="rlr-hr" data-b="l" data-rv="line" aria-hidden="true" />
            <div className="rlr-cell rlr-u" data-level={mode}>
              {c.skills.map((s) => (
                <div className="rlr-list rlr-r" data-rv="text" key={s.label}>
                  <p className="rlr-mono">{s.label}</p>
                  <Folds
                    showFull={mode !== "gist"}
                    full={s.items.map((l) => (
                      <p key={l}>{l}</p>
                    ))}
                    short={<p>{s.gist}</p>}
                  />
                </div>
              ))}
            </div>
          </aside>

          <main className="rlr-main">
            {c.sections.map((sec, si) => (
              <React.Fragment key={sec.title}>
                {si > 0 ? <i className="rlr-hr" data-b="r" data-rv="line" aria-hidden="true" /> : null}
                <h2 className="rlr-h2 rlr-r" data-rv="text">
                  {sec.title}
                </h2>
                <i className="rlr-hr" data-b="r" data-rv="line" aria-hidden="true" />
                {sec.entries.map((j, i) => {
                  const k = "s" + si + "e" + i
                  const level = lv(k)
                  return (
                    <React.Fragment key={k}>
                      {i > 0 ? <i className="rlr-hr" data-b="r" data-rv="line" aria-hidden="true" /> : null}
                      <article className="rlr-job rlr-u" data-level={level} data-open={open[k] ? "" : undefined}>
                        <div className="rlr-meta rlr-r" data-rv="text">
                          <p className="rlr-mono">
                            <b>
                              {j.href ? (
                                <a href={j.href} target="_blank" rel="noreferrer">
                                  {j.org}
                                </a>
                              ) : (
                                j.org
                              )}
                            </b>
                          </p>
                          <p className="rlr-mono">{j.dates}</p>
                          {j.place ? (
                            <div className="rlr-fold" data-f="full" aria-hidden={level === "gist" ? true : undefined}>
                              <div>
                                <p className="rlr-mono">{j.place}</p>
                              </div>
                            </div>
                          ) : null}
                        </div>
                        <div className="rlr-r" data-rv="text">
                          <h3 className="rlr-title">
                            <button type="button" className="rlr-tog" disabled={full} aria-expanded={level === "full"} onClick={() => toggle(k)}>
                              <span>{j.title}</span>
                              <i className="rlr-plus" aria-hidden="true" />
                            </button>
                          </h3>
                          <Folds showFull={level !== "gist"} full={<RichText parts={j.body} />} short={<p className="rlr-short">{j.gist}</p>} />
                        </div>
                      </article>
                    </React.Fragment>
                  )
                })}
              </React.Fragment>
            ))}
            <i className="rlr-hr" data-b="r" data-rv="line" aria-hidden="true" />
            <h2 className="rlr-h2 rlr-r" data-rv="text">
              Certified
            </h2>
            <i className="rlr-hr" data-b="r" data-rv="line" aria-hidden="true" />
            <div className="rlr-cell rlr-u" data-level={mode}>
              <div className="rlr-r" data-rv="text">
                <Folds
                  showFull={mode !== "gist"}
                  full={
                    <div className="rlr-certs">
                      {c.certs.map((k) => (
                        <div className="rlr-list" key={k.name}>
                          <p>{k.name}</p>
                          <p className="rlr-mono">{k.by}</p>
                        </div>
                      ))}
                    </div>
                  }
                  short={<p className="rlr-list">{c.certsGist}</p>}
                />
              </div>
            </div>
          </main>
        </div>

        <section className="rlr-creed">
          <i className="rlr-hr" data-b="both" data-rv="line" aria-hidden="true" />
          <h2 className="rlr-h2 rlr-r" data-rv="text">
            {c.creedTitle}
          </h2>
          {c.creed.map((k, i) => {
            const id = "c" + i
            const level = lv(id)
            return (
              <React.Fragment key={id}>
                <i className="rlr-hr" data-b="both" data-rv="line" aria-hidden="true" />
                <div className="rlr-creed-row rlr-u" data-level={level} data-open={open[id] ? "" : undefined}>
                  <div className="rlr-r" data-rv="text">
                    <h3 className="rlr-word">
                      <button type="button" className="rlr-tog" disabled={full} aria-expanded={level === "full"} onClick={() => toggle(id)}>
                        <span>{k.word}</span>
                        <i className="rlr-plus" aria-hidden="true" />
                      </button>
                    </h3>
                  </div>
                  <div className="rlr-r" data-rv="text">
                    <Folds showFull={level !== "gist"} full={<RichText parts={k.body} />} short={<p className="rlr-short">{k.gist}</p>} />
                  </div>
                </div>
              </React.Fragment>
            )
          })}
        </section>

        <footer className="rlr-foot">
          <i className="rlr-hr" data-b="both" data-rv="line" aria-hidden="true" />
          <div className="rlr-wash" data-foot="" aria-hidden="true">
            <i style={{ "--c": "var(--rlr-blue)", "--s": "56cqw", "--x": "-8%", "--y": "20%", "--d": "18s" } as React.CSSProperties} />
            <i style={{ "--c": "var(--rlr-pink)", "--s": "52cqw", "--x": "34%", "--y": "34%", "--d": "14s" } as React.CSSProperties} />
            <i style={{ "--c": "var(--rlr-peach)", "--s": "58cqw", "--x": "62%", "--y": "16%", "--d": "20s" } as React.CSSProperties} />
          </div>
          <div className="rlr-foot-grid">
            <div className="rlr-r" data-rv="text">
              <p className="rlr-mono">
                <b>Contact</b>
              </p>
            </div>
            <div className="rlr-r" data-rv="text">
              <p className="rlr-closing">{c.closing}</p>
              <a className="rlr-mail" href={"mailto:" + email}>
                {email}
              </a>
              <div className="rlr-foot-row rlr-mono">
                <button type="button" className="rlr-top rlr-mono" onClick={toTop}>
                  Back to top ↑
                </button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default RuledLightResumeTemplate
