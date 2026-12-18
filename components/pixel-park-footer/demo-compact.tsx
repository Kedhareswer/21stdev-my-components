"use client"

import PixelParkFooter from "@/components/ui/pixel-park-footer"

export default function DemoCompact() {
  return (
    <div className="w-full bg-background text-foreground">
      <main className="mx-auto max-w-2xl px-6 pb-14 pt-12">
        <h1 className="text-2xl font-medium tracking-tight">Northwall</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">A smaller park, a different crowd, your own links.</p>
      </main>
      <PixelParkFooter
        brand="Northwall"
        seed={21}
        height="220px"
        links={[
          { label: "Docs", href: "#" },
          { label: "Changelog", href: "#" },
          { label: "Status", href: "#" },
        ]}
        socials={[{ kind: "github", href: "#", label: "GitHub" }, { kind: "x", href: "#", label: "X" }]}
        subscribePlaceholder="you@northwall.dev"
        credit="Made in the snow"
        onSubscribe={(email) => new Promise((resolve) => setTimeout(resolve, 600))}
      />
    </div>
  )
}
