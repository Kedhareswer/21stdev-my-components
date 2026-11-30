"use client"

import LazyFloatPool from "@/components/ui/lazy-float-pool"

export default function Demo() {
  return (
    // w-full matters: 21st centres demos in a flex row, and a flex item left
    // at width:auto shrinks to its contents, which for a canvas is nothing.
    <div className="relative w-full">
      <LazyFloatPool height="720px" touch="draw" />
    </div>
  )
}
