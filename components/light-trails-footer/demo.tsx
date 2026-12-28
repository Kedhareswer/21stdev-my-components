"use client"

import LightTrailsFooter from "@/components/ui/light-trails-footer"

// The footer alone, filling the frame.
export default function LightTrailsFooterDemo() {
  return (
    <div style={{ width: "100%", background: "#020105" }}>
      <LightTrailsFooter height="min(100svh, 900px)" />
    </div>
  )
}
