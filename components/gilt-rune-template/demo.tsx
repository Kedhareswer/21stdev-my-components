"use client"

import GiltRuneTemplate from "@/components/ui/gilt-rune-template"

export default function Demo() {
  // w-full is load-bearing: 21st centres every demo in a flex wrapper, and a
  // flex item left at width:auto shrinks to fit its contents.
  return (
    <div className="w-full">
      <GiltRuneTemplate height="720px" />
    </div>
  )
}
