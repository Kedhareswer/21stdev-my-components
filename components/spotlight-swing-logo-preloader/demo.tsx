"use client"

import * as React from "react"
import SpotlightSwingLogoPreloader from "@/components/ui/spotlight-swing-logo-preloader"

// The preloader on its own; it loops by itself.
export default function Demo() {
  return (
    <div className="w-full">
      <SpotlightSwingLogoPreloader height={420} />
    </div>
  )
}
