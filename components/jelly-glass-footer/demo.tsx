"use client"

import JellyGlassFooter from "@/components/ui/jelly-glass-footer"

export default function Demo() {
  // w-full matters: 21st centres demos in a flex wrapper.
  return (
    <div className="w-full" style={{ background: "#060807" }}>
      <JellyGlassFooter />
    </div>
  )
}
