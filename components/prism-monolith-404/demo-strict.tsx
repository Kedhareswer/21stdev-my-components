"use client"

import PrismMonolith404 from "@/components/ui/prism-monolith-404"

// As a real 404 route: the default height fills the viewport (100svh).
export default function Demo() {
  return (
    <div className="w-full">
      <PrismMonolith404 homeHref="/" />
    </div>
  )
}
