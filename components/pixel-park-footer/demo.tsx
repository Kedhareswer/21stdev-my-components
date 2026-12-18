"use client"

import PixelParkFooter from "@/components/ui/pixel-park-footer"

export default function Demo() {
  // w-full matters: 21st centres demos in a flex wrapper, and a flex item
  // left at width:auto shrinks the footer to nothing.
  return (
    <div className="w-full bg-background text-foreground">
      <main className="mx-auto max-w-2xl px-6 pb-20 pt-16">
        <p className="text-xs text-muted-foreground">Field notes</p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight">Snow week in the park</h1>
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          The first snow came in on Tuesday, and by Thursday the lamps along the avenue had their halos back.
          Scroll down: everyone is out, and the park keeps going while you read.
        </p>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Subscribe below to get the next note in your inbox. It is a short one.
        </p>
      </main>
      <PixelParkFooter />
    </div>
  )
}
