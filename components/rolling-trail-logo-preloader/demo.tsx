"use client"

import * as React from "react"
import RollingTrailLogoPreloader from "@/components/ui/rolling-trail-logo-preloader"

// The preloader on its own; it loops by itself.
export default function Demo() {
  return (
    <div className="w-full">
      <RollingTrailLogoPreloader height={420} />
    </div>
  )
}
