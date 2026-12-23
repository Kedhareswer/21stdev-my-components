"use client"

import DayNightSheetHero from "@/components/ui/day-night-sheet-hero"

export default function DayNightSheetHeroDemo() {
  return (
    <DayNightSheetHero
      height="min(100svh, 720px)"
      line="I design and build interfaces, day and night."
      ctaLabel="See my work"
      ctaHref="#work"
    />
  )
}
