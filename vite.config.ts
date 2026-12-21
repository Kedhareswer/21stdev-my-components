import { execSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"

const root = fileURLToPath(new URL(".", import.meta.url)).replace(/[\\/]$/, "")

// When each component folder last changed in git, so the index can list the
// most recently updated first. Vercel clones shallow, which would stamp every
// older folder with the clone's oldest commit, and its clone has no usable
// origin to deepen from — so fall back to the public repo. No git at all just
// means no dates.
const SITE = "https://kedhar-components.pages.dev/"
const PUBLIC_REPO = "https://github.com/Kedhareswer/21stdev-my-components.git"
function updatedDates() {
  const git = (args: string) =>
    execSync("git " + args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })
  const shallow = () => git("rev-parse --is-shallow-repository").trim() === "true"
  const updated: Record<string, number> = {}
  for (const from of ["", PUBLIC_REPO + " HEAD"]) {
    try {
      if (shallow()) git("fetch --unshallow --quiet " + from)
    } catch {}
  }
  try {
    let at = 0
    // newest commit first, so the first date seen for a slug is its latest
    for (const line of git("log --format=%ct --name-only -- components").split("\n")) {
      if (/^\d+$/.test(line)) at = +line
      const slug = line.match(/^components\/([^/]+)\//)?.[1]
      if (slug && !(slug in updated) && existsSync(root + "/components/" + slug)) updated[slug] = at
    }
  } catch {}
  return updated
}

// slug -> its README catalog section ("Footers", "Hero sections", ...), so the
// index can split templates from components and filter by kind. The README is
// already the hand-kept grouping; a folder missing from it lands in "Other".
function categories() {
  const out: Record<string, string> = {}
  try {
    let section = ""
    for (const line of readFileSync(root + "/README.md", "utf8").split("\n")) {
      const head = line.match(/<summary><b>([^<]+)<\/b>/)
      if (head) section = head[1].trim()
      if (line.startsWith("</details>")) section = ""
      const slug = line.match(/\]\(components\/([^)/]+)\)/)?.[1]
      if (section && slug && !(slug in out)) out[slug] = section
    }
  } catch {}
  return out
}

export default defineConfig({
  // The harness lives in dev/ so the repo root stays just components/ + library/.
  root: "dev",
  define: {
    __UPDATED__: JSON.stringify(updatedDates()),
    __CATEGORIES__: JSON.stringify(categories()),
    // each piece's public 21st.dev page; refresh with scripts/sync-21st-links.mjs
    __LINKS21__: readFileSync(root + "/dev/21st-links.json", "utf8"),
  },
  plugins: [
    react(),
    tailwindcss(),
    // Components load large images from the deployed site (21st caps a file at
    // 200 kB). While developing, serve those same files from dev/public so a
    // new piece shows its pictures before the site is redeployed.
    {
      name: "local-site-assets",
      apply: "serve",
      transform(code, id) {
        if (!id.includes("/components/") || !code.includes(SITE)) return null
        return { code: code.split(SITE).join("/"), map: null }
      },
    },
  ],
  resolve: {
    alias: [
      // Demos import the path a 21st installer ends up with. Map it back onto
      // this repo's one-folder-per-component layout: @/components/ui/foo-bar
      // resolves to components/foo-bar/foo-bar.tsx. No per-component wiring.
      {
        find: /^@\/components\/ui\/([^/]+)$/,
        replacement: root + "/components/$1/$1.tsx",
      },
    ],
  },
  server: {
    // components/ and tests/ sit above dev/.
    fs: { allow: [root] },
  },
  build: {
    // Hosts' Vite presets (Vercel, Netlify, Cloudflare) serve <repo>/dist, not
    // dev/dist. Outside root, Vite only clears the folder when told to.
    outDir: "../dist",
    emptyOutDir: true,
  },
})
