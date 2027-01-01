// After `vite build`: make the site readable by search engines and link previews.
// The index is a single page that draws itself with JavaScript, and demos live
// behind a #hash, so without this there is one page to find and no text on it.
//
//   dist/index.html                 real title, description, preview tags and a plain list of links
//   dist/components/<slug>/         one page per piece: what it is, picture, demo, code
//   dist/react-footers/ ...         one page per README catalog section
//   dist/robots.txt sitemap.xml llms.txt 404.html
//
// Names and sections come from the README catalog, text from each folder's own
// README, so a new piece needs nothing extra. Runs as part of `npm run build`.
import { execSync } from "node:child_process"
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const root = join(dirname(fileURLToPath(import.meta.url)), "..")
const dist = join(root, "dist")
const SITE = "https://kedhar-components.pages.dev"
const REPO = "https://github.com/Kedhareswer/21stdev-my-components"
const PROFILE = "https://21st.dev/@kedhareswer"
// Shown to IndexNow (Bing and others) to prove the site is ours. Public by design.
const INDEXNOW_KEY = "5d0c7b8e4f2a4c19a6e3b7d2f8c14e90"
const read = (p) => readFileSync(join(root, p), "utf8").replace(/\r\n/g, "\n")
if (!existsSync(join(dist, "index.html"))) throw new Error("dist/ not found: run `vite build` first")

// README section -> its page: address, heading, what one piece is called, intro
const KINDS = {
  "Templates & landing pages": ["react-landing-page-templates", "Free React landing page templates", "React template", "Full-page landing pages, portfolios and multi-section sites built with React and Tailwind CSS."],
  "Preloaders & loaders": ["react-preloaders", "Free React preloaders and loading animations", "React preloader", "Loading screens, counters and intro animations for React."],
  "Hero sections": ["react-hero-sections", "Free React hero sections", "React hero section", "Animated and interactive hero sections for landing pages and portfolios."],
  "Navigation & headers": ["react-navigation-headers", "Free React navigation bars and headers", "React navigation component", "Menus, headers and navigation bars with motion."],
  Footers: ["react-footers", "Free React footers", "React footer", "Animated and interactive website footers."],
  "Carousels & sliders": ["react-carousels", "Free React carousels and sliders", "React carousel", "Image carousels, card sliders and 3D galleries you can drag."],
  "Galleries & showcases": ["react-image-galleries", "Free React image galleries", "React image gallery", "Photo galleries and project showcases with interaction."],
  "Scroll & reveal effects": ["react-scroll-animations", "Free React scroll animations", "React scroll animation", "Scroll-driven stories, reveals and text effects."],
  "Buttons, forms & micro-interactions": ["react-buttons-forms", "Free React buttons, forms and micro-interactions", "React UI component", "Buttons, inputs, sliders, sign-in forms and small interactions."],
  "Cards, lists & content sections": ["react-cards-sections", "Free React cards and content sections", "React section component", "Cards, lists, pricing, FAQ, testimonials and feature sections."],
  "Backgrounds, shaders & visual effects": ["react-shader-backgrounds", "Free React shader backgrounds and WebGL effects", "React background effect", "WebGL shaders, animated backgrounds and visual effects."],
}

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")
const json = (o) => JSON.stringify(o).replace(/</g, "\\u003c")
// #region text
// README markdown to plain text, and a description cut at a word
const plain = (s) =>
  s.replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/<[^>]+>/g, "").replace(/\*\*|`/g, "").replace(/(^|\s)[*_]([^*_]+)[*_]/g, "$1$2").replace(/\s+/g, " ").trim()
const cut = (s, n) => (s.length <= n ? s : s.slice(0, n - 1).replace(/\s+\S*$/, "").replace(/[\s,;:.\u2014-]+$/, "") + "\u2026")
// The opening of a folder README: paragraphs and bullets before the first
// heading, table or code block.
const opening = (md) => {
  const blocks = []
  for (const line of md.replace(/^# .*$/m, "").trim().split("\n")) {
    if (/^(#|\||```|<|import |---)/.test(line)) { if (blocks.some((b) => b.text)) break; continue }
    if (!line.trim()) { blocks.push({ text: "" }); continue }
    const item = line.match(/^\s*[-*] (.*)/)
    const last = blocks[blocks.length - 1]
    if (item) blocks.push({ li: true, text: item[1] })
    else if (last?.text) last.text += " " + line.trim()
    else blocks.push({ text: line })
  }
  return blocks.map((b) => ({ ...b, text: plain(b.text) })).filter((b) => b.text && !/:$/.test(b.text))
}
// #endregion

const links21 = JSON.parse(read("dev/21st-links.json"))
const updated = {}
try {
  let day = ""
  for (const line of execSync("git log --format=@%cs --name-only -- components", { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 }).split("\n")) {
    if (line[0] === "@") day = line.slice(1)
    const slug = line.match(/^components\/([^/]+)\//)?.[1]
    if (slug) updated[slug] ??= day
  }
} catch {}

const title = (slug) => slug.replace(/(^|-)(\w)/g, (_, d, c) => (d ? " " : "") + c.toUpperCase())
const pieces = []
let section = ""
for (const line of read("README.md").split("\n")) {
  const head = line.match(/<summary><b>([^<]+)<\/b>/)
  if (head) section = head[1].trim()
  if (line.startsWith("</details>")) section = ""
  const slug = line.match(/\]\(components\/([^)/]+)\)/)?.[1]
  if (!section || !slug || pieces.some((p) => p.slug === slug) || !existsSync(join(root, "components", slug, "demo.tsx"))) continue
  if (!KINDS[section]) throw new Error("no search page for README section: " + section)
  const [, name, summary] = line.split(" | ").length > 2 ? line.match(/^\| (.*?) \| (.*?) \|/) : []
  const own = join("components", slug, "README.md")
  const body = existsSync(join(root, own)) ? opening(read(own)) : []
  const row = plain(summary ?? "")
  if (!body.length && row.length > 3) body.push({ text: row })
  const label = plain(name ?? "")
  const thumb = join(root, "media", slug, "thumb.webp")
  if (existsSync(thumb)) {
    mkdirSync(join(dist, "thumbs"), { recursive: true })
    copyFileSync(thumb, join(dist, "thumbs", slug + ".webp"))
  }
  pieces.push({
    slug, section, body,
    name: /^[a-z0-9-]*$/.test(label) ? title(slug) : label,
    summary: row.length > 3 ? row : body[0]?.text ?? "",
    thumb: existsSync(thumb) ? "/thumbs/" + slug + ".webp" : null,
    on21st: links21.templates[slug] ? "https://21st.dev/community/templates/" + links21.templates[slug] : links21.components[slug] ? PROFILE + "/components/" + links21.components[slug] : null,
  })
}
const templates = pieces.filter((p) => p.section === "Templates & landing pages").length
const round = Math.floor(pieces.length / 10) * 10
const person = { "@type": "Person", name: "Kedhareswer Naidu", url: "https://kedhar.pages.dev/", sameAs: ["https://github.com/Kedhareswer", PROFILE, "https://www.linkedin.com/in/kedhareswernaidu/"] }

const head = ({ title, description, path, image = "/og.jpg", data, robots }) => `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    ${robots ? `<meta name="robots" content="${robots}" />` : `<link rel="canonical" href="${SITE + path}" />
    <meta name="robots" content="index,follow,max-image-preview:large" />`}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Kedhar Components" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:url" content="${SITE + path}" />
    <meta property="og:image" content="${SITE + image}" />${image === "/og.jpg" ? `
    <meta property="og:image:type" content="image/jpeg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="380+ free React components and templates, with pictures of six of them" />` : ""}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:creator" content="@kedhareswe69896" />${data ? `
    <script type="application/ld+json">${json({ "@context": "https://schema.org", ...data })}</script>` : ""}`

const CSS = `:root{color-scheme:light dark;--bg:#fff;--fg:#0a0a0a;--mut:#5f5f66;--line:#e4e4e7}@media(prefers-color-scheme:dark){:root{--bg:#0a0a0a;--fg:#fafafa;--mut:#a1a1aa;--line:#27272a}}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}main,header,footer{max-width:1080px;margin:0 auto;padding:0 20px}header,footer{padding-top:24px;padding-bottom:24px;font-size:14px;color:var(--mut)}footer{border-top:1px solid var(--line);margin-top:72px}nav{display:flex;flex-wrap:wrap;gap:6px 18px}a{color:inherit;text-underline-offset:4px}h1{font-size:clamp(32px,5vw,52px);line-height:1.08;letter-spacing:-.03em;margin:20px 0 16px;text-wrap:balance}h2{font-size:24px;letter-spacing:-.02em;margin:56px 0 20px}.text{max-width:68ch}.lead{font-size:19px;color:var(--mut)}.shot{display:block;margin:28px 0;border:1px solid var(--line);border-radius:10px;overflow:hidden}.shot img{display:block;width:100%;height:auto}.go{display:flex;flex-wrap:wrap;gap:12px;margin:28px 0}.go a{padding:10px 20px;border:1px solid var(--line);border-radius:99px;text-decoration:none;font-weight:500}.go a:first-child{background:var(--fg);color:var(--bg);border-color:var(--fg)}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:28px 22px;padding:0;margin:0;list-style:none}.grid img{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:8px}.grid a{text-decoration:none;font-weight:500}.grid span{display:block;margin-top:10px}.grid p{margin:4px 0 0;font-size:14px;line-height:1.45;color:var(--mut)}:focus-visible{outline:2px solid currentColor;outline-offset:3px}`

const kindNav = Object.values(KINDS).map(([path, h]) => `<a href="/${path}/">${esc(h.replace(/^Free /, ""))}</a>`).join("\n      ")
const page = (meta, main) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${head(meta)}
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <style>${CSS}</style>
  </head>
  <body>
    <header><nav aria-label="Site"><a href="/">All components and templates</a><a href="${REPO}">GitHub</a><a href="${PROFILE}">21st.dev</a></nav></header>
    <main>
${main}
    </main>
    <footer><nav aria-label="Browse by kind">
      ${kindNav}
    </nav><p>Made by <a href="https://kedhar.pages.dev/">Kedhareswer Naidu</a>. Free to view, copy and adapt unless a folder says otherwise.</p></footer>
  </body>
</html>
`
const card = (p, h = "") => `<li><a href="/components/${p.slug}/">${p.thumb ? `<img src="${p.thumb}" alt="${esc(p.name)}" width="640" height="400" loading="lazy" decoding="async" />` : ""}<span>${esc(p.name)}</span></a>${h}</li>`
const crumbs = (...items) => ({ "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + path })) })
const put = (path, html) => {
  mkdirSync(join(dist, path), { recursive: true })
  writeFileSync(join(dist, path, "index.html"), html)
}

for (const p of pieces) {
  const [kindPath, kindTitle, one] = KINDS[p.section]
  const same = pieces.filter((o) => o.section === p.section)
  const at = same.indexOf(p)
  const related = [...same.slice(at + 1), ...same.slice(0, at)].slice(0, 8)
  const first = p.body[0]?.text ?? `${p.name} is a free ${one}.`
  const description = cut(`${/^a |^an |^the /i.test(first) || first.length > 60 ? "" : `Free ${one}. `}${first}`, 118) + " Free React + Tailwind code, live demo."
  const image = p.thumb ?? "/og.jpg"
  let html = "", list = false
  for (const b of p.body.slice(1)) {
    if (!!b.li !== list) { html += list ? "</ul>" : "<ul>"; list = !!b.li }
    html += b.li ? `<li>${esc(b.text)}</li>` : `<p>${esc(b.text)}</p>`
  }
  if (list) html += "</ul>"
  put("components/" + p.slug, page({
    title: cut(p.name, 42) + ` | Free ${one}`, description, path: `/components/${p.slug}/`, image,
    data: { "@graph": [
      { "@type": "SoftwareSourceCode", name: p.name, description: cut(first, 300), url: `${SITE}/components/${p.slug}/`, codeRepository: `${REPO}/tree/main/components/${p.slug}`, programmingLanguage: "TypeScript", runtimePlatform: "React", image: SITE + image, isAccessibleForFree: true, author: person, ...(updated[p.slug] && { dateModified: updated[p.slug] }) },
      crumbs(["Home", "/"], [kindTitle, `/${kindPath}/`], [p.name, `/components/${p.slug}/`]),
    ] },
  }, `      <p><a href="/${kindPath}/">${esc(kindTitle)}</a></p>
      <h1>${esc(p.name)}</h1>
      <p class="text lead">${esc(first)}</p>
      <div class="go"><a href="/#${p.slug}">Open the live demo</a><a href="${REPO}/tree/main/components/${p.slug}">Code on GitHub</a>${p.on21st ? `<a href="${p.on21st}">Install from 21st.dev</a>` : ""}</div>
      ${p.thumb ? `<a class="shot" href="/#${p.slug}"><img src="${p.thumb}" alt="${esc(p.name)}, a free ${esc(one)}" width="640" height="400" /></a>` : ""}
      <div class="text">${html}
      <h2>Use it in your project</h2>
      <p>${esc(p.name)} is a free ${esc(one)} written in TypeScript with Tailwind CSS. It works in shadcn/ui projects: copy the component file from GitHub into <code>components/ui</code> and import it${p.on21st ? ", or install it from its 21st.dev page" : ""}.</p></div>
      <h2>More ${esc(kindTitle.replace(/^Free /, ""))}</h2>
      <ul class="grid">${related.map((r) => card(r)).join("\n      ")}</ul>`))
}

for (const [kind, [path, h1, , intro]] of Object.entries(KINDS)) {
  const list = pieces.filter((p) => p.section === kind)
  const text = `${list.length} of them, each with a live demo and its full source code. Built with TypeScript and Tailwind CSS, ready for shadcn/ui projects.`
  put(path, page({
    title: `${h1} (${list.length}) | Kedhar Components`, description: cut(`${intro} ${list.length} free pieces with live demos and source code.`, 158), path: `/${path}/`, image: "/og.jpg",
    data: { "@graph": [
      { "@type": "CollectionPage", name: h1, description: intro, url: `${SITE}/${path}/`, author: person, mainEntity: { "@type": "ItemList", numberOfItems: list.length, itemListElement: list.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: `${SITE}/components/${p.slug}/` })) } },
      crumbs(["Home", "/"], [h1, `/${path}/`]),
    ] },
  }, `      <h1>${esc(h1)}</h1>
      <p class="text lead">${esc(intro)} ${esc(text)}</p>
      <ul class="grid">${list.map((p) => card(p, p.summary ? `<p>${esc(cut(p.summary, 110))}</p>` : "")).join("\n      ")}</ul>`))
}

// The index: its own tags, and a plain version of itself inside #root. React
// replaces it; a #demo address drops it at once so a demo never flashes it.
const homeTitle = `${round}+ Free React Components & Templates | Tailwind CSS, shadcn`
const homeText = `${pieces.length - templates} free React components and ${templates} landing page templates with live demos and source code: heroes, footers, preloaders, carousels, shaders. Tailwind CSS.`
const index = readFileSync(join(dist, "index.html"), "utf8")
const fallback = `<main class="min-h-full bg-background px-4 py-10 text-foreground sm:px-8 sm:py-14"><div class="mx-auto max-w-7xl"><header class="mb-8 border-b border-border pb-6"><h1 class="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Free React components and templates</h1><p class="mt-2 text-sm text-muted-foreground">${esc(homeText)}</p></header>${Object.entries(KINDS).map(([kind, [path, h]]) => `<h2><a href="/${path}/">${esc(h)}</a></h2><ul>${pieces.filter((p) => p.section === kind).map((p) => `<li><a href="/components/${p.slug}/">${esc(p.name)}</a></li>`).join("")}</ul>`).join("")}</div></main>`
const ROOT = '<div id="root"></div>'
if (!index.includes(ROOT) || !/<title>.*<\/title>/.test(index)) throw new Error("dist/index.html changed shape")
writeFileSync(join(dist, "index.html"), index
  .replace(/<title>.*<\/title>/, () => head({ title: homeTitle, description: cut(homeText, 165), path: "/", data: { "@graph": [{ "@type": "WebSite", name: "Kedhar Components", url: SITE + "/", description: homeText, author: person }] } }))
  .replace(ROOT, () => `<div id="root">${fallback}</div><script>location.hash.length>1&&(document.getElementById("root").textContent="")</script>`))

writeFileSync(join(dist, "404.html"), page({ title: "Page not found | Kedhar Components", description: "This page does not exist.", path: "/404", robots: "noindex" }, `      <h1>This page does not exist</h1>\n      <p class="lead"><a href="/">See all ${pieces.length} components and templates</a></p>`))
writeFileSync(join(dist, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`)
writeFileSync(join(dist, INDEXNOW_KEY + ".txt"), INDEXNOW_KEY)
const newest = Object.values(updated).sort().at(-1)
const urls = [["/", newest], ...Object.values(KINDS).map(([p]) => [`/${p}/`, newest]), ...pieces.map((p) => [`/components/${p.slug}/`, updated[p.slug], p.thumb])]
writeFileSync(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.map(([u, d, img]) => `<url><loc>${SITE + u}</loc>${d ? `<lastmod>${d}</lastmod>` : ""}${img ? `<image:image><image:loc>${SITE + img}</image:loc></image:image>` : ""}</url>`).join("\n")}\n</urlset>\n`)
writeFileSync(join(dist, "llms.txt"), `# Kedhar Components\n\n> ${homeText}\n\nMade by Kedhareswer Naidu. Source: ${REPO}\n\n${Object.entries(KINDS).map(([kind, [path, h]]) => `## ${h}\n\n${SITE}/${path}/\n\n${pieces.filter((p) => p.section === kind).map((p) => `- [${p.name}](${SITE}/components/${p.slug}/)${p.summary ? ": " + cut(p.summary, 160) : ""}`).join("\n")}`).join("\n\n")}\n`)
console.log(`seo: ${pieces.length} piece pages, ${Object.keys(KINDS).length} kind pages, sitemap with ${urls.length} addresses`)
