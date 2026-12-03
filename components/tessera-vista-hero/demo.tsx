"use client"

import TesseraVistaHero from "@/components/ui/tessera-vista-hero"

// min(100svh, 900px): up to 900 px on a desktop page, and exactly the frame in 21st's short preview, so it never scrolls.
export default function TesseraVistaHeroDemo() {
  return <TesseraVistaHero height="min(100svh, 900px)" />
}
