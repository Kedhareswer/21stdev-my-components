"use client"

import * as React from "react"
import StrokeInterlockLogoPreloader from "@/components/ui/stroke-interlock-logo-preloader"

// The preloader on its own; it loops by itself.
export default function Demo() {
  return (
    <div className="w-full">
      <StrokeInterlockLogoPreloader height={420} />
    </div>
  )
}
