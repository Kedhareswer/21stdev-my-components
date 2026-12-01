"use client"

import * as React from "react"
import ArcFoldLogoPreloader from "@/components/ui/arc-fold-logo-preloader"

// The preloader on its own; it loops by itself.
export default function Demo() {
  return (
    <div className="w-full">
      <ArcFoldLogoPreloader height={420} />
    </div>
  )
}
