"use client"

import SealedPopupLetter from "@/components/ui/sealed-popup-letter"

export default function Demo() {
  return (
    // w-full matters: 21st centres demos in a flex wrapper, and a flex item at
    // width:auto shrinks to its contents.
    <div className="relative w-full">
      <SealedPopupLetter
        height="min(100svh, 900px)"
        onSubscribe={() => new Promise((resolve) => setTimeout(resolve, 900))}
      />
    </div>
  )
}
