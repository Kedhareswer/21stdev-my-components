"use client"

import ValeWaitlistFooter from "@/components/ui/vale-waitlist-footer"

export default function Demo() {
  return (
    // w-full matters: 21st centres demos in a flex wrapper, and a flex item at
    // width:auto shrinks to its contents.
    <div className="relative w-full">
      <ValeWaitlistFooter
        height={420}
        onJoin={() => new Promise((resolve) => setTimeout(resolve, 1100))}
      />
    </div>
  )
}
