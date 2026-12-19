"use client"

import SmokeShardFooter from "@/components/ui/smoke-shard-footer"

// Without link columns: the call to action, the field and the wordmark.
export default function DemoCompact() {
  return <SmokeShardFooter height={600} columns={[]} heading="Let's build something good." />
}
