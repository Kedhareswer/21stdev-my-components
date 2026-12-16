"use client"

import * as React from "react"

/**
 * Ruled Light Résumé Template
 *
 * A one-page résumé on a warm sheet, ruled by hairlines into a narrow left
 * column and a wide right one. It stays a résumé: one grid, three type roles,
 * nothing in the way of the words. The awe is in how it reads:
 *
 * - Intro: a thin line of light draws across the blank sheet while it counts
 *   to 100; the light then opens out of that line into the whole page, the
 *   rules draw themselves and the name rises letter by letter.
 * - Skim reading: every section falls back to a quiet grey while a
 *   highlighter of the same light draws under the phrases that matter, as
 *   each block comes into view, so the eye jumps from mark to mark.
 * - Light: the gradient is the paper itself. It flows across the sheet from
 *   left to right, and quickens and brightens while the pointer is on it.
 * - Save PDF floats with the reader, ringed by how far they have read, and
 *   prints a clean, full, single A4 sheet from a private frame, so the host
 *   page never has to be print-styled.
 *
 * One file, `react` only. Fonts load from Google Fonts.
 */

const FONTS =
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;500&family=Geist+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&display=swap"

/** A paragraph as plain strings and [marked] phrases. */
export type Rich = Array<string | [string]>
/** Plain text, or Rich when part of it should be highlighted. */
export type Line = string | Rich

export type Entry = { org: string; href?: string; dates: string; place?: string; title: string; body: Rich }

export type ResumeContent = {
  role: string
  roleAside: string
  /** Profile paragraph, header right column. */
  profile: Line
  contacts: { label: string; href: string }[]
  education: { school: string; lines: Line[] }[]
  skills: { label: string; items: Line[] }[]
  certs: { name: Line; by: string }[]
  /** Right column: Experience, Projects, or any other ruled list. */
  sections: { title: string; entries: Entry[] }[]
  /** Status line in the footer. */
  closing: string
}

export type RuledLightResumeTemplateProps = {
  /** Definite height of the template; the sheet scrolls inside it. */
  height?: string
  name?: string
  email?: string
  /** Replace any part of the copy. */
  content?: Partial<ResumeContent>
  className?: string
}

const DEFAULT: ResumeContent = {
  role: "Software developer",
  roleAside: "+ AI engineer",
  profile: [
    "Software developer with a background in ",
    ["AI and machine learning"],
    ". Built web applications, ",
    ["document-processing systems"],
    " and data tools across internships and production work. Likes solving problems with code, keeps learning, and prefers ",
    ["building things that actually work"],
    ".",
  ],
  contacts: [
    { label: "kedhar.pages.dev", href: "https://kedhar.pages.dev/" },
    { label: "github.com/Kedhareswer", href: "https://github.com/Kedhareswer" },
    { label: "linkedin.com/in/kedhareswernaidu", href: "https://www.linkedin.com/in/kedhareswernaidu/" },
    { label: "kaggle.com/kedhareswernaidu", href: "https://www.kaggle.com/kedhareswernaidu" },
  ],
  education: [
    { school: "Lovely Professional University", lines: [[["B.Tech, Computer Science"]], "2021 to 2025", [["CGPA 7.74"]]] },
    { school: "Sri Siddhartha Junior College", lines: [[["Intermediate, Science"]], "2019 to 2021", [["889 marks"]]] },
    { school: "Vijaya Bharathi EM High School", lines: [[["Matriculation"]], "2019", [["GPA 9.5"]]] },
  ],
  skills: [
    { label: "Languages", items: [[["Python, TypeScript"], ", JavaScript"], "SQL, R, HTML, CSS"] },
    { label: "AI / ML", items: [[["PyTorch"], ", TensorFlow, Scikit-learn"], ["Pandas, NumPy, OpenCV, ", ["RAG"]]] },
    { label: "Web", items: [[["React, Next.js"], ", Tailwind CSS"], [["FastAPI"], ", Node.js, Express, WebSocket"]] },
    { label: "Data and cloud", items: [["MySQL, Neon, ", ["vector DBs"]], "Power BI, Tableau", [["AWS"], ", Azure, Vercel"]] },
  ],
  certs: [
    { name: [["Deep Research with LangGraph"]], by: "LangChain Academy, 2025" },
    { name: [["Model Context Protocol"]], by: "Anthropic, 2025" },
    { name: [["Neo4j Certified Professional"]], by: "Neo4j, 2025" },
    { name: [["Python for Data Science"]], by: "Infosys, 2025" },
    { name: [["GANs & Diffusion Models"]], by: "TensorFlow, PyTorch, 2025" },
    { name: [["PyTorch Essential Training"]], by: "Deep learning, 2025" },
    { name: [["AWS Solutions Architecture"]], by: "Forage job simulation, 2024" },
    { name: [["Data Science Essentials"]], by: "Reliance Foundation, 2024" },
    { name: [["Responsible AI"]], by: "Google, 2024" },
  ],
  sections: [
    {
      title: "Experience",
      entries: [
        {
          org: "DiligenceVault",
          dates: "01/26 to now",
          title: "Software developer",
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
          body: ["Trained generative AI models and ", ["evaluated mathematical content"], ", improving answer accuracy."],
        },
        {
          org: "Psyliq",
          dates: "01/24 to 02/24",
          place: "Internship",
          title: "Data analyst intern",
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
          body: ["A collaborative research workspace built on ", ["AI agents and WebSocket"], ". React, Node.js."],
        },
        {
          org: "QuantumPDF",
          href: "https://kedhar.pages.dev/case-study/quantumpdf",
          dates: "06/25",
          title: "PDF intelligence assistant",
          body: ["A PDF intelligence assistant ", ["built on retrieval-augmented generation"], ". Next.js 15, vector DB, LLMs."],
        },
        {
          org: "Data Notebook",
          href: "https://kedhar.pages.dev/case-study/data-notebook",
          dates: "04/25",
          title: "Interactive data analysis platform",
          body: ["An ", ["interactive data analysis platform"], ". Next.js, Radix UI, Recharts."],
        },
        {
          org: "21st.dev",
          href: "https://21st.dev/@kedhareswer",
          dates: "2025 to now",
          title: "Open-source React components",
          body: ["Published ", ["237 open-source UI and motion components"], ", with ", ["10M views"], " and 67.5K bookmarks."],
        },
      ],
    },
  ],
  closing: "Open to collaborate",
}

// #region rlr-logic
/* Pure helpers. Lifted out and run by tests/ruled-light-resume-template.test.mjs. */
/** Milliseconds from the moment the fonts are ready. The count runs to load, then the light opens. */
export const INTRO = { load: 1250, lineAt: 1380, lineSpread: 460, textAt: 1700, textSpread: 520, end: 3300 }
/** The flowing light: px a second, how much faster it runs under the pointer, how far it settles once you scroll. */
export const FLOW = { speed: 22, hover: 3.6, fade: 0.42 }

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
/** A line as Rich parts, whether it came in as plain text or already marked. */
export function asRich(l: Line): Rich {
  return typeof l === "string" ? [l] : l
}
/** Text of a line without its marks. */
export function lineText(l: Line): string {
  return richText(asRich(l))
}
/** Where a band of light sits after travelling `off` px across a sheet `w` wide: always in [-w, 0), so two tiles cover it. */
export function flowX(off: number, w: number): number {
  if (!(w > 0)) return 0
  const m = off % w
  return (m < 0 ? m + w : m) - w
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
export function pad3(n: number): string {
  return n < 10 ? "00" + n : n < 100 ? "0" + n : "" + n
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
  ".rlr-root{position:relative;width:100%;overflow-x:hidden;overflow-y:auto;container:rlr / inline-size;background:var(--color-background);color:var(--color-foreground);font-family:Geist,Inter,system-ui,-apple-system,'Segoe UI',sans-serif;font-size:14.5px;line-height:1.55;text-align:left;-webkit-font-smoothing:antialiased;scrollbar-width:none;--rlr-e:cubic-bezier(.2,.7,.1,1);--rlr-faint:#bbb5aa;--rlr-serif:'Instrument Serif','Iowan Old Style','Palatino Linotype',Georgia,serif;--rlr-mono:'Geist Mono',ui-monospace,'SF Mono',Menlo,Consolas,monospace}",
  ".rlr-root::-webkit-scrollbar{display:none}",
  ".rlr-root *,.rlr-root *::before,.rlr-root *::after{box-sizing:border-box}",
  ".rlr-page{position:relative;display:flex;flex-direction:column;min-height:100%;isolation:isolate;--g:clamp(18px,4cqw,56px);--side:max(var(--g),calc((100cqw - 1280px)/2));--p:clamp(12px,1.5cqw,22px);--c1:clamp(196px,26cqw,330px)}",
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

  /* flowing light: the sheet's own gradient, pinned to the view */
  ".rlr-flowpin{position:sticky;top:0;z-index:0;height:0;pointer-events:none}",
  ".rlr-flow{position:absolute;left:0;top:0;width:100%;height:var(--rlr-vh,100svh);overflow:hidden;-webkit-mask:linear-gradient(transparent,#000 25%,#000 75%,transparent) 50% 50%/100% 400% no-repeat;mask:linear-gradient(transparent,#000 25%,#000 75%,transparent) 50% 50%/100% 400% no-repeat;transition:-webkit-mask-size 1.2s cubic-bezier(.6,0,.2,1),mask-size 1.2s cubic-bezier(.6,0,.2,1)}",
  ".rlr-root:not([data-phase]) .rlr-flow,.rlr-root[data-phase=pre] .rlr-flow{-webkit-mask-size:100% 0%;mask-size:100% 0%;transition:none}",
  ".rlr-root[data-phase=draw] .rlr-flow{-webkit-mask-size:100% 18%;mask-size:100% 18%;transition:-webkit-mask-size 1.25s cubic-bezier(.3,.7,.2,1),mask-size 1.25s cubic-bezier(.3,.7,.2,1)}",
  ".rlr-root[data-phase=done] .rlr-flow{-webkit-mask:none;mask:none}",
  ".rlr-band{position:absolute;left:0;top:0;width:200%;height:100%;will-change:transform;backface-visibility:hidden;background-repeat:repeat-x;background-size:50% 100%}",
  ".rlr-band[data-k=a]{background-image:radial-gradient(36% 58% at 27% 4%,rgba(255,206,164,.95),rgba(255,206,164,0) 70%),radial-gradient(38% 52% at 71% 10%,rgba(248,190,210,.9),rgba(248,190,210,0) 70%),radial-gradient(30% 50% at 50% 74%,rgba(200,220,247,.62),rgba(200,220,247,0) 70%)}",
  ".rlr-band[data-k=b]{background-image:radial-gradient(22% 30% at 20% 48%,rgba(255,206,164,.85),rgba(255,206,164,0) 70%),radial-gradient(22% 34% at 52% 18%,rgba(251,232,171,.85),rgba(251,232,171,0) 70%),radial-gradient(22% 30% at 80% 52%,rgba(248,190,210,.8),rgba(248,190,210,0) 70%),radial-gradient(24% 36% at 44% 90%,rgba(200,220,247,.7),rgba(200,220,247,0) 70%)}",
  ".rlr-load{position:absolute;left:0;top:0;width:100%;height:var(--rlr-vh,100svh);display:grid;grid-template-rows:auto 1px auto;align-content:center;justify-items:center;row-gap:16px;opacity:0;transition:opacity .45s ease-out}",
  ".rlr-root[data-phase=pre] .rlr-load,.rlr-root[data-phase=draw] .rlr-load{opacity:1}",
  ".rlr-load p{margin:0;font:400 11px/17px var(--rlr-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--color-muted-foreground);font-variant-numeric:tabular-nums;transition:transform .7s var(--rlr-e),opacity .4s ease-out}",
  ".rlr-load p b{font-weight:500;color:var(--color-foreground)}",
  ".rlr-root[data-phase=set] .rlr-load p:first-child{transform:translateY(-10px);opacity:0}",
  ".rlr-root[data-phase=set] .rlr-load p:last-child{transform:translateY(10px);opacity:0}",
  ".rlr-load i{display:block;width:min(360px,58cqw);height:1px;background:linear-gradient(90deg,rgba(242,162,92,0),#f2a25c 18%,#ea7fa6 50%,#7fa9e6 82%,rgba(127,169,230,0));transform:scaleX(0);transition:transform 1.25s cubic-bezier(.3,.7,.2,1)}",
  ".rlr-root[data-phase=draw] .rlr-load i{transform:scaleX(1)}",
  ".rlr-root[data-phase=set] .rlr-load i{transform:scaleX(3.4);opacity:0;transition:transform .9s cubic-bezier(.3,.7,.2,1),opacity .6s ease-out .15s}",

  /* floating Save PDF, ringed by how far the reader is */
  ".rlr-dock{position:sticky;bottom:0;z-index:4;display:flex;justify-content:center;align-items:center;height:84px;pointer-events:none;transition:opacity .6s ease-out,transform .8s var(--rlr-e)}",
  ".rlr-root:not([data-phase=done]) .rlr-dock{opacity:0;transform:translateY(16px)}",
  ".rlr-save{pointer-events:auto;display:inline-flex;align-items:center;gap:10px;height:44px;padding:0 18px 0 9px;border:1px solid var(--color-border);border-radius:999px;background:rgba(250,248,243,.96);box-shadow:inset 0 1px 0 rgba(255,255,255,.75),0 12px 30px -14px rgba(70,45,20,.34),0 2px 6px -2px rgba(70,45,20,.12);color:var(--color-foreground);font:500 11px/1 var(--rlr-mono);letter-spacing:.09em;text-transform:uppercase;white-space:nowrap;cursor:pointer;transition:transform .5s var(--rlr-e),background-color .35s ease-out,color .35s ease-out,box-shadow .5s var(--rlr-e)}",
  ".rlr-save{position:relative;isolation:isolate}",
  ".rlr-save::before{content:'';position:absolute;inset:-1px;z-index:-1;border-radius:inherit;background:linear-gradient(100deg,#ffd9b8,#f9cddb 48%,#d2e1f8);opacity:0;transition:opacity .45s ease-out}",
  ".rlr-save:hover{transform:translateY(-3px);border-color:rgba(234,127,166,.35);box-shadow:inset 0 1px 0 rgba(255,255,255,.75),0 18px 36px -14px rgba(234,127,166,.55),0 3px 8px -2px rgba(70,45,20,.14)}",
  ".rlr-save:hover::before{opacity:1}",
  ".rlr-save:active{transform:translateY(-1px) scale(.98)}",
  ".rlr-save svg{display:block;width:26px;height:26px;flex:none;overflow:visible}",
  ".rlr-save circle{fill:none;stroke-width:1.6}",
  ".rlr-save .rlr-track{stroke:currentColor;opacity:.16}",
  ".rlr-save .rlr-prog{stroke-linecap:round;stroke-dasharray:100;transform:rotate(-90deg);transform-origin:13px 13px}",
  ".rlr-save .rlr-arrow{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}",
  ".rlr-save:hover .rlr-arrow{animation:rlr-bob 1.2s cubic-bezier(.45,0,.25,1) infinite}",
  "@keyframes rlr-bob{0%,100%{transform:translateY(-1.2px)}50%{transform:translateY(1.8px)}}",
  ".rlr-save[data-busy] .rlr-prog{stroke-dashoffset:0 !important;transition:stroke-dashoffset .7s var(--rlr-e)}",
  ".rlr-save[data-busy] .rlr-arrow{animation:rlr-drop .7s var(--rlr-e) both}",
  "@keyframes rlr-drop{0%{transform:none;opacity:1}55%{transform:translateY(5px);opacity:0}56%{transform:translateY(-5px);opacity:0}100%{transform:none;opacity:1}}",
  ".rlr-save span{display:block;padding-top:1px}",
  ".rlr-save:focus-visible,.rlr-root a:focus-visible,.rlr-top:focus-visible{outline:2px solid var(--color-foreground);outline-offset:3px;border-radius:4px}",
  ".rlr-save:focus-visible{border-radius:999px}",

  /* header */
  ".rlr-head{position:relative;padding-top:clamp(30px,4.6cqw,66px)}",
  ".rlr-name{margin:0 var(--side);padding:0 var(--p) .06em;font:italic 400 clamp(56px,13.4cqw,196px)/.9 var(--rlr-serif);letter-spacing:-.022em;white-space:nowrap;clip-path:inset(-.12em -.3em -.04em -.3em)}",
  ".rlr-name span{display:inline-block;transform:translateY(118%) rotate(5deg);transform-origin:0 100%;transition:transform 1.05s var(--rlr-e);transition-delay:calc(120ms + var(--i)*40ms)}",
  ".rlr-root[data-phase=set] .rlr-name span,.rlr-root[data-phase=done] .rlr-name span{transform:none}",
  ".rlr-info{display:grid;grid-template-columns:var(--c1) minmax(0,1fr);align-items:baseline;margin:clamp(12px,2cqw,26px) var(--side) 0}",
  ".rlr-info>div{padding:0 var(--p) clamp(18px,2.4cqw,30px)}",
  ".rlr-mono{font:400 11.5px/1.7 var(--rlr-mono);letter-spacing:.05em;text-transform:uppercase;color:var(--color-muted-foreground);margin:0}",
  ".rlr-mono b{font-weight:500;color:var(--color-foreground)}",
  ".rlr-role{margin:0 0 8px;font-size:17px;line-height:1.35;font-weight:500}",
  ".rlr-role span{font-weight:400;color:var(--rlr-faint)}",
  ".rlr-profile{margin:0;padding-top:6px;max-width:34em;font:400 clamp(19px,1.9cqw,26px)/1.3 var(--rlr-serif);letter-spacing:-.003em;color:var(--color-foreground)}",
  ".rlr-links{margin:0;padding:0;list-style:none;color:var(--color-muted-foreground);font-size:15px;line-height:1.6}",
  ".rlr-root a{color:inherit;text-decoration:none;background:linear-gradient(currentColor,currentColor) 0 100%/0 1px no-repeat;transition:background-size .45s var(--rlr-e),color .3s ease-out}",
  ".rlr-root a:hover{color:var(--color-foreground);background-size:100% 1px}",

  /* body */
  ".rlr-body{display:grid;grid-template-columns:var(--c1) minmax(0,1fr);margin:0 var(--side)}",
  ".rlr-h2{margin:0;padding:clamp(20px,2.8cqw,34px) var(--p) 12px;font:400 clamp(24px,2.3cqw,30px)/1.1 var(--rlr-serif);letter-spacing:-.005em}",
  ".rlr-cell{padding:16px var(--p) 8px}",
  ".rlr-cell p{margin:0}",
  ".rlr-certs{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,max(190px,calc((100% - 2*var(--p)) / 3))),1fr));column-gap:var(--p)}",
  ".rlr-list{margin:0 0 16px;color:var(--color-muted-foreground)}",
  ".rlr-list .rlr-mono{color:var(--color-foreground);margin-bottom:2px}",
  ".rlr-job{position:relative;display:grid;grid-template-columns:clamp(118px,13cqw,170px) minmax(0,1fr);column-gap:var(--p);padding:18px var(--p) 20px}",
  ".rlr-job::before{content:'';position:absolute;top:-1px;left:0;right:calc(-1*var(--side));height:1px;background:linear-gradient(90deg,#f2a25c,#ea7fa6 48%,#7fa9e6);transform:scaleX(0);transform-origin:0 50%;transition:transform .7s var(--rlr-e)}",
  ".rlr-meta .rlr-mono{line-height:1.6}",
  ".rlr-meta a{position:relative;z-index:1}",
  ".rlr-cell .rlr-list .rlr-mono+p{margin-top:0}",
  ".rlr-certs .rlr-list{margin-bottom:0;padding-bottom:10px}",
  ".rlr-certs .rlr-list .rlr-mono{color:var(--color-muted-foreground);margin:0}",
  ".rlr-title{margin:0;font:500 11.5px/1.6 var(--rlr-mono);letter-spacing:.06em;text-transform:uppercase}",
  ".rlr-rich{margin:5px 0 0;max-width:62ch;padding-right:.16em;color:var(--color-muted-foreground);transition:color .5s ease-out}",
  ".rlr-root mark{color:inherit;background:linear-gradient(100deg,var(--h1),var(--h2)) 0 78%/0 68% no-repeat;border-radius:2px;padding:0 .14em;margin:0 -.14em;-webkit-box-decoration-break:clone;box-decoration-break:clone;transition:background-size .5s var(--rlr-e),color .45s ease-out}",
  ".rlr-root mark[data-c='0']{--h1:#ffdcbd;--h2:#fbd0dc}",
  ".rlr-root mark[data-c='1']{--h1:#f9cfdc;--h2:#d5e2f8}",
  ".rlr-root mark[data-c='2']{--h1:#d2e1f8;--h2:#fbeab5}",
  ".rlr-root [data-level=skim] .rlr-rich,.rlr-root [data-level=skim] .rlr-sk{color:var(--rlr-faint)}",
  ".rlr-root [data-level=skim] mark{color:var(--color-foreground)}",
  ".rlr-root [data-level=skim] [data-in] mark,.rlr-root [data-level=skim][data-in] mark{background-size:100% 68%;transition:background-size .8s var(--rlr-e) calc(var(--rd,0ms) + var(--m)*90ms + 420ms),color .45s ease-out}",

  /* foot */
  ".rlr-foot{position:relative;margin:auto var(--side) 0}",
  ".rlr-foot-grid{display:grid;grid-template-columns:var(--c1) minmax(0,1fr);align-items:baseline}",
  ".rlr-foot-grid>div{padding:clamp(16px,1.8cqw,22px) var(--p)}",
  ".rlr-foot-r{display:flex;justify-content:flex-end}",
  ".rlr-status{display:flex;align-items:center;gap:10px}",
  ".rlr-dot{flex:none;width:7px;height:7px;border-radius:50%;background:linear-gradient(135deg,#f2a25c,#ea7fa6);animation:rlr-pulse 2.6s ease-in-out infinite}",
  "@keyframes rlr-pulse{0%,100%{box-shadow:0 0 0 0 rgba(234,127,166,.45)}60%{box-shadow:0 0 0 6px rgba(234,127,166,0)}}",
  ".rlr-top{padding:0;border:0;background:none;cursor:pointer}",
  ".rlr-top:hover,.rlr-foot-row a:hover{color:var(--color-foreground)}",

  "@media (hover:hover){.rlr-job:hover::before{transform:scaleX(1)}}",

  /* narrow: one column, experience first */
  "@container rlr (max-width:759px){",
  ".rlr-vr[data-k=m]{display:none}",
  ".rlr-hr[data-b]{margin-left:calc(-1*var(--side));margin-right:calc(-1*var(--side))}",
  ".rlr-info,.rlr-body,.rlr-foot-grid{grid-template-columns:minmax(0,1fr)}",
  ".rlr-info>div:first-child{padding-bottom:10px}",
  ".rlr-info>div:first-child .rlr-mono{display:flex;gap:0 14px;flex-wrap:wrap}",
  ".rlr-main{order:-1}",
  ".rlr-job{grid-template-columns:minmax(0,1fr);row-gap:4px}",
  ".rlr-job::before{left:calc(-1*var(--side))}",
  ".rlr-meta{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 12px}",
  ".rlr-band[data-k=a]{background-image:radial-gradient(64% 20% at 48% 3%,rgba(255,206,164,.95),rgba(255,206,164,0) 70%),radial-gradient(62% 20% at 52% 26%,rgba(248,190,210,.85),rgba(248,190,210,0) 70%),radial-gradient(64% 22% at 50% 78%,rgba(200,220,247,.6),rgba(200,220,247,0) 70%)}",
  ".rlr-band[data-k=b]{background-image:radial-gradient(56% 16% at 50% 48%,rgba(255,206,164,.8),rgba(255,206,164,0) 70%),radial-gradient(52% 14% at 50% 12%,rgba(251,232,171,.8),rgba(251,232,171,0) 70%),radial-gradient(56% 16% at 50% 94%,rgba(248,190,210,.5),rgba(248,190,210,0) 70%)}",
  "}",

  ".rlr-root[data-reset] *,.rlr-root[data-reset] *::before{transition:none !important}",
  "@media (prefers-reduced-motion:reduce){.rlr-root *,.rlr-root *::before,.rlr-root *::after{transition:none !important;animation:none !important}.rlr-r,.rlr-name span{opacity:1 !important;transform:none !important;filter:none !important}.rlr-hr,.rlr-vr{clip-path:none !important}.rlr-flow{-webkit-mask:none !important;mask:none !important}.rlr-dock{opacity:1 !important;transform:none !important}.rlr-load{display:none}}",
].join("\n")

/* Only ever used inside the private print frame. */
const PRINT_CSS = [
  "@page{size:A4;margin:0}",
  ".rlr-print{width:210mm;height:auto !important;overflow:visible;font-size:9.4px;line-height:1.5;-webkit-print-color-adjust:exact;print-color-adjust:exact}",
  ".rlr-print .rlr-page{--g:10mm;--side:10mm;--c1:50mm;--p:3.8mm;min-height:296mm}",
  ".rlr-print *,.rlr-print *::before,.rlr-print *::after{transition:none !important;animation:none !important}",
  ".rlr-print .rlr-r,.rlr-print .rlr-name span{opacity:1 !important;transform:none !important;filter:none !important}",
  ".rlr-print .rlr-hr,.rlr-print .rlr-vr{clip-path:none !important}",
  ".rlr-print .rlr-head::before{content:'';position:absolute;left:0;right:0;top:0;height:118mm;z-index:-1;background:radial-gradient(34% 54% at 26% 0%,rgba(255,206,164,.9),rgba(255,206,164,0) 70%),radial-gradient(36% 50% at 72% 6%,rgba(248,190,210,.85),rgba(248,190,210,0) 70%),radial-gradient(26% 40% at 50% 40%,rgba(251,232,171,.6),rgba(251,232,171,0) 70%),radial-gradient(28% 50% at 8% 70%,rgba(200,220,247,.7),rgba(200,220,247,0) 70%)}",
  ".rlr-print .rlr-dock{display:none !important}",
  ".rlr-print .rlr-head{padding-top:6mm}",
  ".rlr-print .rlr-name{font-size:79px}",
  ".rlr-print .rlr-info{margin-top:3mm}",
  ".rlr-print .rlr-info>div{padding-bottom:3mm}",
  ".rlr-print .rlr-role{font-size:11px;margin-bottom:3px}",
  ".rlr-print .rlr-role span{display:block}",
  ".rlr-print .rlr-links{font-size:9.4px;line-height:1.5}",
  ".rlr-print .rlr-profile{font-size:14px}",
  ".rlr-print .rlr-mono,.rlr-print .rlr-title{font-size:7.4px}",
  ".rlr-print .rlr-h2{font-size:16.8px;padding-top:3mm;padding-bottom:1.4mm}",
  ".rlr-print .rlr-job{padding-top:1.45mm;padding-bottom:1.6mm;grid-template-columns:26mm minmax(0,1fr);break-inside:avoid}",
  ".rlr-print .rlr-rich{margin-top:1.5px;max-width:none}",
  ".rlr-print .rlr-cell{padding-top:2.1mm;padding-bottom:1mm}",
  ".rlr-print .rlr-certs{grid-template-columns:repeat(3,minmax(0,1fr))}",
  ".rlr-print .rlr-foot{display:none}",
  ".rlr-print .rlr-list{margin-bottom:1.3mm}",
  ".rlr-print .rlr-list .rlr-mono{margin-bottom:1px}",
  ".rlr-print .rlr-certs .rlr-list{padding-bottom:1.4mm}",
].join("\n")

/** Counts marks through one section, so the three highlighter colours cycle across it; each line draws its own marks in order. */
type MarkCount = { n: number }

function Marked(props: { line: Line; count: MarkCount }) {
  const parts = asRich(props.line)
  let k = 0
  return (
    <>
      {parts.map((p, i) => {
        if (typeof p === "string") return <React.Fragment key={i}>{p}</React.Fragment>
        const n = props.count.n++
        return (
          <mark key={i} data-c={String(n % 3)} style={{ "--m": k++ } as React.CSSProperties}>
            {p[0]}
          </mark>
        )
      })}
    </>
  )
}

function RichText(props: { parts: Rich; className?: string }) {
  return (
    <p className={"rlr-rich" + (props.className ? " " + props.className : "")}>
      <Marked line={props.parts} count={{ n: 0 }} />
    </p>
  )
}

export function RuledLightResumeTemplate(props: RuledLightResumeTemplateProps) {
  const height = props.height ?? "100svh"
  const name = props.name ?? "Kedhareswer"
  const email = props.email ?? "kedhareswer.12110626@gmail.com"
  const c: ResumeContent = { ...DEFAULT, ...(props.content || {}) }

  const [busy, setBusy] = React.useState(false)
  const rootRef = React.useRef(null as HTMLDivElement | null)
  const pageRef = React.useRef(null as HTMLDivElement | null)
  const flowRef = React.useRef(null as HTMLDivElement | null)
  const bandA = React.useRef(null as HTMLElement | null)
  const bandB = React.useRef(null as HTMLElement | null)
  const countRef = React.useRef(null as HTMLElement | null)
  const ringRef = React.useRef(null as SVGCircleElement | null)
  const busyTimer = React.useRef(0)
  const gid = React.useId().replace(/:/g, "")

  const eduCount = { n: 0 }
  const skillCount = { n: 0 }
  const certCount = { n: 0 }

  /* Intro: a line of light counts to 100, then the light opens out of it into the sheet. */
  React.useEffect(() => {
    const root = rootRef.current
    const count = countRef.current
    if (!root || !count) return
    const items = Array.from(root.querySelectorAll("[data-rv]")) as HTMLElement[]
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let alive = true
    let raf = 0
    let io = null as IntersectionObserver | null
    const timers: number[] = []

    root.setAttribute("data-reset", "")
    for (const e of items) {
      e.removeAttribute("data-in")
      e.style.transitionDelay = ""
    }
    if (reduce) {
      for (const e of items) e.setAttribute("data-in", "")
      root.setAttribute("data-phase", "done")
      root.removeAttribute("data-reset")
      return
    }
    root.scrollTop = 0
    count.textContent = "000"
    root.setAttribute("data-phase", "pre")

    const start = () => {
      if (!alive) return
      root.removeAttribute("data-reset")
      root.setAttribute("data-phase", "draw")
      const t0 = performance.now()
      const vh = root.clientHeight || 1
      const top0 = root.getBoundingClientRect().top
      io = new IntersectionObserver(
        (entries) => {
          const since = performance.now() - t0
          for (const en of entries) {
            if (!en.isIntersecting) continue
            const el = en.target as HTMLElement
            if (io) io.unobserve(el)
            const top = en.boundingClientRect.top - (en.rootBounds ? en.rootBounds.top : top0)
            const d = Math.round(revealDelay(el.dataset.rv || "text", top / vh, since)) + "ms"
            el.style.transitionDelay = d
            el.style.setProperty("--rd", d)
            el.setAttribute("data-in", "")
          }
        },
        { root, rootMargin: "0px 0px -5% 0px" },
      )
      for (const e of items) io.observe(e)
      const tick = (now: number) => {
        const k = clamp01((now - t0) / (INTRO.load - 90))
        count.textContent = pad3(Math.round(easeOut3(k) * 100))
        if (k < 1 && alive) raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
      timers.push(
        window.setTimeout(() => root.setAttribute("data-phase", "set"), INTRO.load),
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
  }, [])

  /* The light flows across the sheet; the pointer on it quickens and brightens it. Scrolling fills the ring. */
  React.useEffect(() => {
    const root = rootRef.current
    const flow = flowRef.current
    const a = bandA.current
    const b = bandB.current
    const ring = ringRef.current
    if (!root || !flow || !a || !b) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let w = 1
    let h = 1
    let speed = 1
    let glow = 0
    let fade = 1
    let hover = false
    let raf = 0
    let last = 0
    /* The drift runs on the compositor, so scrolling and reveals on the main thread never stall it.
       JS only eases the playback rate and the glow while the pointer arrives or leaves. */
    const motion = !reduce && typeof a.animate === "function"
    const durA = () => (w / FLOW.speed) * 1000
    const durB = () => (w / (FLOW.speed * 1.75)) * 1000
    const frames = () => [{ transform: "translate3d(" + -w + "px,0,0)" }, { transform: "translate3d(0,0,0)" }]
    let lenA = 1
    let lenB = 1
    let animA = null as Animation | null
    let animB = null as Animation | null
    const opacity = () => {
      flow.style.opacity = (fade * (0.86 + 0.14 * glow)).toFixed(3)
    }
    const place = () => {
      if (!motion) {
        a.style.transform = "translate3d(" + flowX(0, w).toFixed(1) + "px,0,0)"
        b.style.transform = "translate3d(" + flowX(w * 0.37, w).toFixed(1) + "px,0,0)"
        return
      }
      const fa = animA && animA.effect ? ((Number(animA.currentTime) || 0) % lenA) / lenA : 0
      const fb = animB && animB.effect ? ((Number(animB.currentTime) || 0) % lenB) / lenB : 0.37
      lenA = durA()
      lenB = durB()
      if (!animA || !animB) {
        animA = a.animate(frames(), { duration: lenA, iterations: Infinity, easing: "linear" })
        animB = b.animate(frames(), { duration: lenB, iterations: Infinity, easing: "linear" })
      } else {
        ;(animA.effect as KeyframeEffect).setKeyframes(frames())
        ;(animB.effect as KeyframeEffect).setKeyframes(frames())
        animA.effect!.updateTiming({ duration: lenA })
        animB.effect!.updateTiming({ duration: lenB })
      }
      animA.currentTime = fa * lenA
      animB.currentTime = fb * lenB
      animA.playbackRate = speed
      animB.playbackRate = speed
    }
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const to = hover ? FLOW.hover : 1
      speed = damp(speed, to, 2.2, dt)
      glow = damp(glow, hover ? 1 : 0, 2.6, dt)
      const settled = Math.abs(speed - to) < 0.004 && Math.abs(glow - (hover ? 1 : 0)) < 0.004
      if (settled) {
        speed = to
        glow = hover ? 1 : 0
      }
      if (animA && animB) {
        animA.playbackRate = speed
        animB.playbackRate = speed
      }
      opacity()
      raf = settled ? 0 : requestAnimationFrame(tick)
    }
    const ease = () => {
      if (!motion || raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const scroll = () => {
      const s = root.scrollTop
      fade = 1 - FLOW.fade * clamp01(s / (h * 0.9))
      if (ring) ring.style.strokeDashoffset = (100 - 100 * clamp01(s / Math.max(1, root.scrollHeight - h))).toFixed(2)
      if (!raf) opacity()
    }
    const size = () => {
      w = root.clientWidth || 1
      h = root.clientHeight || 1
      root.style.setProperty("--rlr-vh", h + "px")
      place()
      scroll()
    }
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return
      hover = true
      ease()
    }
    const leave = () => {
      hover = false
      ease()
    }
    size()
    const ro = new ResizeObserver(size)
    ro.observe(root)
    const vis = new IntersectionObserver((en) => {
      const seen = en[0] ? en[0].isIntersecting : true
      for (const an of [animA, animB]) {
        if (!an) continue
        if (seen) an.play()
        else an.pause()
      }
    })
    vis.observe(root)
    root.addEventListener("pointerenter", enter)
    root.addEventListener("pointerleave", leave)
    root.addEventListener("scroll", scroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      if (animA) animA.cancel()
      if (animB) animB.cancel()
      ro.disconnect()
      vis.disconnect()
      root.removeEventListener("pointerenter", enter)
      root.removeEventListener("pointerleave", leave)
      root.removeEventListener("scroll", scroll)
    }
  }, [])

  React.useEffect(() => () => window.clearTimeout(busyTimer.current), [])

  /* Print a clean, full sheet from a private frame: the host page is never print-styled. */
  const savePdf = () => {
    const page = pageRef.current
    if (!page) return
    setBusy(true)
    window.clearTimeout(busyTimer.current)
    busyTimer.current = window.setTimeout(() => setBusy(false), 1400)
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
      '</style></head><body style="margin:0"><div class="rlr-root rlr-print" data-phase="done" style="' +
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

  return (
    <div
      ref={rootRef}
      className={"rlr-root" + (props.className ? " " + props.className : "")}
      style={{ height, "--rlr-grain": GRAIN, ...PALETTE } as React.CSSProperties}
    >
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={FONTS} />
      <style>{CSS}</style>
      <div className="rlr-flowpin" aria-hidden="true">
        <div ref={flowRef} className="rlr-flow">
          <i ref={bandA} className="rlr-band" data-k="a" />
          <i ref={bandB} className="rlr-band" data-k="b" />
        </div>
        <div className="rlr-load">
          <p>
            <b>{name}</b>
          </p>
          <i />
          <p ref={countRef as React.RefObject<HTMLParagraphElement>}>000</p>
        </div>
      </div>
      <div ref={pageRef} className="rlr-page">
        <i className="rlr-vr" data-k="l" data-rv="line" aria-hidden="true" />
        <i className="rlr-vr" data-k="m" data-rv="line" aria-hidden="true" />
        <i className="rlr-vr" data-k="r" data-rv="line" aria-hidden="true" />

        <header className="rlr-head">
          <h1 className="rlr-name" aria-label={name}>
            {name.split("").map((ch, i) => (
              <span key={i} aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>
                {ch === " " ? " " : ch}
              </span>
            ))}
          </h1>
          <div className="rlr-info">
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
            <div className="rlr-r" data-rv="text" data-level="skim">
              <p className="rlr-profile rlr-sk">
                <Marked line={c.profile} count={{ n: 0 }} />
              </p>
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
            <div className="rlr-cell">
              {c.education.map((e) => (
                <div className="rlr-list rlr-r" data-rv="text" data-level="skim" key={e.school}>
                  <p className="rlr-mono">{e.school}</p>
                  {e.lines.map((l, i) => (
                    <p className="rlr-sk" key={i}>
                      <Marked line={l} count={eduCount} />
                    </p>
                  ))}
                </div>
              ))}
            </div>
            <h2 className="rlr-h2 rlr-r" data-rv="text">
              Skills
            </h2>
            <i className="rlr-hr" data-b="l" data-rv="line" aria-hidden="true" />
            <div className="rlr-cell">
              {c.skills.map((s) => (
                <div className="rlr-list rlr-r" data-rv="text" data-level="skim" key={s.label}>
                  <p className="rlr-mono">{s.label}</p>
                  {s.items.map((l, i) => (
                    <p className="rlr-sk" key={i}>
                      <Marked line={l} count={skillCount} />
                    </p>
                  ))}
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
                  return (
                    <React.Fragment key={k}>
                      {i > 0 ? <i className="rlr-hr" data-b="r" data-rv="line" aria-hidden="true" /> : null}
                      <article className="rlr-job rlr-u" data-level="skim">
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
                          {j.place ? <p className="rlr-mono">{j.place}</p> : null}
                        </div>
                        <div className="rlr-r" data-rv="text">
                          <h3 className="rlr-title">{j.title}</h3>
                          <RichText parts={j.body} />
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
            <div className="rlr-cell">
              <div className="rlr-certs rlr-r" data-rv="text" data-level="skim">
                {c.certs.map((k, i) => (
                  <div className="rlr-list" key={i}>
                    <p className="rlr-sk">
                      <Marked line={k.name} count={certCount} />
                    </p>
                    <p className="rlr-mono">{k.by}</p>
                  </div>
                ))}
              </div>
            </div>
          </main>
        </div>

        <footer className="rlr-foot">
          <i className="rlr-hr" data-b="both" data-rv="line" aria-hidden="true" />
          <div className="rlr-foot-grid">
            <div className="rlr-r" data-rv="text">
              <p className="rlr-mono rlr-status">
                <i className="rlr-dot" aria-hidden="true" />
                <b>{c.closing}</b>
              </p>
            </div>
            <div className="rlr-r rlr-foot-r" data-rv="text">
              <button type="button" className="rlr-top rlr-mono" onClick={toTop}>
                Back to top ↑
              </button>
            </div>
          </div>
        </footer>

        <div className="rlr-dock">
          <button type="button" className="rlr-save" data-busy={busy ? "" : undefined} onClick={savePdf} aria-label="Save as PDF">
            <svg viewBox="0 0 26 26" aria-hidden="true">
              <defs>
                <linearGradient id={gid + "g"} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#f2a25c" />
                  <stop offset=".5" stopColor="#ea7fa6" />
                  <stop offset="1" stopColor="#7fa9e6" />
                </linearGradient>
              </defs>
              <circle className="rlr-track" cx="13" cy="13" r="11" />
              <circle ref={ringRef} className="rlr-prog" cx="13" cy="13" r="11" pathLength={100} stroke={"url(#" + gid + "g)"} style={{ strokeDashoffset: 100 }} />
              <path className="rlr-arrow" d="M13 8.2v8.4M9.6 13.4 13 16.8l3.4-3.4" />
            </svg>
            <span>Save PDF</span>
          </button>
        </div>
      </div>
    </div>
  )
}

export default RuledLightResumeTemplate
