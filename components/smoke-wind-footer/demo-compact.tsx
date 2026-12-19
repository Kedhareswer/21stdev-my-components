"use client"

import SmokeWindFooter from "@/components/ui/smoke-wind-footer"

// Without link columns: the call to action, the field and the wordmark.
export default function DemoCompact() {
  return <SmokeWindFooter height={600} columns={[]} heading="Let's build something good." />
}
