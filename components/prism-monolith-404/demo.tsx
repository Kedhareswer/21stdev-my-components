"use client"

import PrismMonolith404 from "@/components/ui/prism-monolith-404"

// The screen powers on when it scrolls into view (about 3.5 s), then idles:
// the 404 glitches now and then, stars twinkle, a shooting star crosses.
// Move the pointer to shift the sky, clouds, monolith and trees in parallax.
export default function Demo() {
  return (
    // w-full: 21st centres demos in a flex wrapper that would shrink this to 0px.
    // min(100svh, 720px): about 720 px on a page, never taller than 21st's preview frame.
    <div className="w-full">
      <PrismMonolith404 height="min(100svh, 720px)" />
    </div>
  )
}
