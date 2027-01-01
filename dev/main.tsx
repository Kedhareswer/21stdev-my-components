import * as React from "react"
import { createRoot } from "react-dom/client"
import "./styles.css"

// Every demo in every component folder, found automatically. Adding a component
// folder is the only step — nothing here needs editing. Lazy, so each demo is
// its own chunk and a deployed workshop only downloads the one being viewed.
const modules = import.meta.glob<{ default: React.ComponentType }>(
  "../components/*/demo*.tsx",
)

// The index's pictures: media/<slug>/thumb.webp, 640 x 400. Optional — a component
// without one still gets its card, with its name where the picture would be.
const thumbs = import.meta.glob<string>("../media/*/thumb.webp", {
  eager: true,
  query: "?url",
  import: "default",
})

const demos = Object.entries(modules)
  .map(([path, load]) => {
    const [, slug, file] = path.match(/components\/([^/]+)\/(demo[^.]*)\.tsx$/) ?? []
    const variant = file === "demo" ? "default" : file.slice(5)
    return { id: variant === "default" ? slug : slug + "/" + variant, slug, variant, Comp: React.lazy(load) }
  })
  // Default demo first within each component, then extra variants.
  .sort((a, b) => a.id.localeCompare(b.id))

const nameOf = (slug: string) => slug.replace(/(^|-)(\w)/g, (_, dash, c) => (dash ? " " : "") + c.toUpperCase())

// slug -> unix seconds it was last committed (vite.config.ts). A folder git
// hasn't seen yet is the newest thing here, so it sorts to the top.
declare const __UPDATED__: Record<string, number>
const updatedAt = (slug: string) => __UPDATED__[slug] ?? Number.MAX_SAFE_INTEGER

// Each component's source on GitHub. Only folders git has seen get a link: an
// uncommitted folder isn't on GitHub yet, and its link would 404.
const REPO = "https://github.com/Kedhareswer/21stdev-my-components/tree/main/components/"
const codeUrl = (slug: string) => (slug in __UPDATED__ ? REPO + slug : null)

// slug -> README catalog section, and each piece's public 21st.dev page (vite.config.ts).
declare const __CATEGORIES__: Record<string, string>
declare const __LINKS21__: { components: Record<string, string>; templates: Record<string, string> }
// #region kind
const TEMPLATES = "Templates & landing pages"
// The folder name decides what is a template, whatever the README says or has
// not said yet, so a piece still being built never shows up under Components.
const isTemplate = (slug: string) => /-(template|landing|portfolio)$/.test(slug)
// Kinds a new folder's name gives away before it has its README row.
const KIND_BY_ENDING: Record<string, string> = {
  hero: "Hero sections",
  footer: "Footers",
  preloader: "Preloaders & loaders",
  loader: "Preloaders & loaders",
}
const kindOf = (slug: string, catalog: Record<string, string>) =>
  isTemplate(slug) ? TEMPLATES : (catalog[slug] ?? KIND_BY_ENDING[slug.split("-").pop() ?? ""] ?? "Other")
// #endregion
const categoryOf = (slug: string) => kindOf(slug, __CATEGORIES__)
const link21 = (slug: string) =>
  slug in __LINKS21__.templates
    ? "https://21st.dev/community/templates/" + __LINKS21__.templates[slug]
    : slug in __LINKS21__.components
      ? "https://21st.dev/@kedhareswer/components/" + __LINKS21__.components[slug]
      : null

// One card per component, most recently updated first (name breaks ties), its default demo first.
const components = [...new Set(demos.map((d) => d.slug))]
  .sort((a, b) => updatedAt(b) - updatedAt(a) || a.localeCompare(b))
  .map((slug) => ({
    slug,
    name: nameOf(slug),
    thumb: thumbs["../media/" + slug + "/thumb.webp"],
    demos: demos.filter((d) => d.slug === slug),
    code: codeUrl(slug),
    on21st: link21(slug),
    category: categoryOf(slug),
    template: categoryOf(slug) === TEMPLATES,
  }))

// The component kinds, in README order, with how many of each.
const kinds = [...new Set(Object.values(__CATEGORIES__).concat(Object.values(KIND_BY_ENDING), "Other"))]
  .filter((k) => k !== TEMPLATES)
  .map((k) => ({ kind: k, count: components.filter((c) => !c.template && c.category === k).length }))
  .filter((k) => k.count > 0)

// The index's filters live in the query string (next to ?dark), so opening a demo
// and pressing back lands on the same filtered list.
type Filters = { tab: "templates" | "components"; kind: string; q: string }
const readFilters = (): Filters => {
  const p = new URLSearchParams(location.search)
  const kind = p.get("kind") ?? ""
  return {
    tab: p.get("tab") === "components" ? "components" : "templates",
    kind: kinds.some((k) => k.kind === kind) ? kind : "",
    q: p.get("q") ?? "",
  }
}
const writeFilters = (f: Filters) => {
  const p = new URLSearchParams(location.search)
  p.set("tab", f.tab)
  f.kind && f.tab === "components" ? p.set("kind", f.kind) : p.delete("kind")
  f.q ? p.set("q", f.q) : p.delete("q")
  history.replaceState(null, "", "?" + p.toString().replace(/=(&|$)/g, "$1") + location.hash)
}

// The title search engines see is written by scripts/build-seo.mjs; keep it.
const INDEX_TITLE = document.title

// No chrome. A toolbar sitting over a full-bleed component is the one thing the
// workshop must never do, so the demo and the theme come off the URL instead.
// No hash, or one that names no demo, is the index of every component.
const find = (hash: string) => demos.find((d) => d.id === decodeURIComponent(hash.slice(1))) ?? null
const pick = () => find(location.hash)

function Workshop() {
  const [current, setCurrent] = React.useState(pick)
  // where the index was scrolled to, to come back to it
  const indexY = React.useRef(0)

  React.useEffect(() => {
    const onHash = (e: HashChangeEvent) => {
      if (!find(new URL(e.oldURL).hash)) indexY.current = scrollY
      setCurrent(pick())
    }
    addEventListener("hashchange", onHash)
    return () => removeEventListener("hashchange", onHash)
  }, [])

  React.useEffect(() => {
    const dark = new URLSearchParams(location.search).has("dark")
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.style.colorScheme = dark ? "dark" : "light"
  }, [])

  // a demo opens at its top; the index comes back where it was left
  React.useLayoutEffect(() => {
    scrollTo(0, current ? 0 : indexY.current)
    const variant = current && current.variant !== "default" ? " / " + current.variant : ""
    document.title = current ? nameOf(current.slug) + variant + " | Free React component" : INDEX_TITLE
  }, [current])

  if (!demos.length) {
    return (
      <p className="p-8 text-sm text-muted-foreground">
        No demos found. Add components/&lt;slug&gt;/demo.tsx
      </p>
    )
  }

  if (!current) return <Index />

  return (
    <div key={current.id} className="h-full w-full">
      <React.Suspense fallback={null}>
        <current.Comp />
      </React.Suspense>
    </div>
  )
}

function Index() {
  const [filters, setFilters] = React.useState(readFilters)
  const set = (patch: Partial<Filters>) =>
    setFilters((f) => {
      const next = { ...f, ...patch }
      writeFilters(next)
      return next
    })
  const { tab, kind, q } = filters
  const needle = q.trim().toLowerCase()
  const shown = components.filter(
    (c) =>
      c.template === (tab === "templates") &&
      (tab === "templates" || !kind || c.category === kind) &&
      (!needle || c.name.toLowerCase().includes(needle) || c.slug.includes(needle)),
  )
  const templateCount = components.filter((c) => c.template).length
  const tabClass = (on: boolean) =>
    "rounded-full px-4 py-1.5 text-sm transition-colors motion-reduce:transition-none " +
    (on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")
  const field =
    "h-9 rounded-full border border-border bg-background px-4 text-sm text-foreground outline-none focus-visible:border-foreground"

  return (
    <main className="min-h-full bg-background px-4 py-10 text-foreground sm:px-8 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-border pb-6">
          <div>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Free React components and templates</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {templateCount} templates and {components.length - templateCount} components by Kedhareswer Naidu, code included.
              Each opens full screen; your browser's back button brings you back here.
            </p>
          </div>
          <p className="flex gap-5 text-sm">
            <a
              href="https://github.com/Kedhareswer/21stdev-my-components"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-muted-foreground"
            >
              All the code on GitHub
            </a>
            <a
              href="https://21st.dev/@kedhareswer"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-muted-foreground"
            >
              Install them on 21st.dev
            </a>
          </p>
        </header>
        <div className="mb-10 flex flex-wrap items-center gap-3">
          <div role="tablist" aria-label="Kind of work" className="flex rounded-full border border-border p-1">
            <button role="tab" aria-selected={tab === "templates"} className={tabClass(tab === "templates")} onClick={() => set({ tab: "templates" })}>
              Templates <span className="opacity-60">{templateCount}</span>
            </button>
            <button role="tab" aria-selected={tab === "components"} className={tabClass(tab === "components")} onClick={() => set({ tab: "components" })}>
              Components <span className="opacity-60">{components.length - templateCount}</span>
            </button>
          </div>
          {tab === "components" ? (
            <select aria-label="Filter components by kind" value={kind} onChange={(e) => set({ kind: e.target.value })} className={field + " w-full pr-8 sm:w-auto"}>
              <option value="">All kinds ({components.length - templateCount})</option>
              {kinds.map((k) => (
                <option key={k.kind} value={k.kind}>
                  {k.kind} ({k.count})
                </option>
              ))}
            </select>
          ) : null}
          <input
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={q}
            onChange={(e) => set({ q: e.target.value })}
            className={field + " w-full sm:ml-auto sm:w-64"}
          />
        </div>
        {shown.length ? null : <p className="py-16 text-center text-sm text-muted-foreground">Nothing matches that.</p>}
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {shown.map((c) => (
            <li key={c.slug}>
              <a href={"#" + c.demos[0].id} className="group block">
                <div className="aspect-[16/10] overflow-hidden rounded-md border border-border bg-muted">
                  {c.thumb ? (
                    <img
                      src={c.thumb}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      width={640}
                      height={400}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-6 text-center font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
                      {c.name}
                    </div>
                  )}
                </div>
              </a>
              <p className="mt-3 text-sm">
                <a href={"#" + c.demos[0].id} className="font-medium hover:underline underline-offset-4">
                  {c.name}
                </a>
              </p>
              <p className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground">
                {c.on21st ? (
                  <a href={c.on21st} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">
                    21st.dev
                  </a>
                ) : null}
                {c.code ? (
                  <a href={"/components/" + c.slug + "/"} className="underline underline-offset-4 hover:text-foreground">
                    About
                  </a>
                ) : null}
                {c.code ? (
                  <a href={c.code} target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-foreground">
                    GitHub
                  </a>
                ) : null}
                {tab === "components" && !kind ? <span>{c.category}</span> : null}
              </p>
              {c.demos.length > 1 ? (
                <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {c.demos.slice(1).map((d) => (
                    <a key={d.id} href={"#" + d.id} className="underline-offset-4 hover:text-foreground hover:underline">
                      {d.variant}
                    </a>
                  ))}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

console.info(
  "21st workshop — the index is " + location.origin + "/; open a demo with a hash, add ?dark for the dark check:\n" +
    demos.map((d) => "  " + location.origin + "/#" + d.id).join("\n"),
)

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <Workshop />
  </React.StrictMode>,
)
