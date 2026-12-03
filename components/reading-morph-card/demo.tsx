"use client"

import ReadingMorphCard from "@/components/ui/reading-morph-card"

// Fills the viewport (up to 1200 px) and centres the card. In a short preview
// frame the card gives up height, never width, so nothing scrolls.
export default function Demo() {
  return (
    <div
      style={{
        height: "min(100svh, 1200px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "36px 16px",
        overflow: "hidden",
      }}
    >
      <ReadingMorphCard height="min(544px, calc(100svh - 72px))" />
    </div>
  )
}
