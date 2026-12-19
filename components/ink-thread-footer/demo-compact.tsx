"use client"

import InkThreadFooter from "@/components/ui/ink-thread-footer"

export default function DemoCompact() {
  return (
    <InkThreadFooter
      height={640}
      word="hi"
      heading="Let's build something."
      columns={[
        { title: "Work", links: [{ label: "Project 01" }, { label: "Project 02" }] },
        { title: "Clients", links: [{ label: "Client 1" }, { label: "Client 2" }] },
      ]}
    />
  )
}
