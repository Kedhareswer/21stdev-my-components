"use client"

import * as React from "react"
import BracketLockLogoPreloader from "@/components/ui/bracket-lock-logo-preloader"

// The preloader on its own; it loops by itself.
export default function Demo() {
  return (
    <div className="w-full">
      <BracketLockLogoPreloader height={420} />
    </div>
  )
}
