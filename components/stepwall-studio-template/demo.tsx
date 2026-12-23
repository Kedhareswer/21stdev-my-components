"use client"

import StepwallStudioTemplate from "@/components/ui/stepwall-studio-template"

export default function Demo() {
  // w-full is load-bearing: 21st centres every demo in a flex wrapper, and a
  // flex item left at width:auto shrinks to fit its contents.
  return (
    <div className="w-full">
      <StepwallStudioTemplate height="720px" />
    </div>
  )
}
